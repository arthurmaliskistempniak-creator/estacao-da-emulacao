// Estação da Emulação - processo principal (Electron)
const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const fs = require('fs');
const { spawn, execFile, execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const { rankFromIndex } = require('./covers');
const { EXT, matchScanned, stripExt } = require('./scan');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null;
let child = null;           // emulador rodando agora
let configPath = null;
let driveRoot = null;       // ex: "D:\\"
let settings = {};
const gamesById = new Map();
const coverMiss = new Set(); // capas que já tentamos e não achamos
let wasFullScreen = false;
let emusCfg = {};

/* ------------------------------------------------------------------ */
/* Config                                                              */
/* ------------------------------------------------------------------ */
function exeDir() {
  return process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath);
}

function configCandidates() {
  const bundled = path.join(__dirname, 'config', 'games.json');
  if (!app.isPackaged) return [bundled];
  return [path.join(exeDir(), 'games.json'), bundled];
}

function ensureConfigBesideExe() {
  // Na primeira vez que o EXE roda, copia o games.json padrão pro lado dele,
  // assim fica fácil editar sem abrir nada.
  if (!app.isPackaged) return;
  const beside = path.join(exeDir(), 'games.json');
  try {
    if (!fs.existsSync(beside)) {
      fs.copyFileSync(path.join(__dirname, 'config', 'games.json'), beside);
    }
  } catch (_) { /* pasta sem permissão de escrita: usa o embutido */ }
}

function loadConfig() {
  for (const p of configCandidates()) {
    try {
      if (!fs.existsSync(p)) continue;
      const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
      return { cfg: JSON.parse(raw), path: p };
    } catch (e) {
      return { error: `Erro lendo ${p}: ${e.message}` };
    }
  }
  return { error: 'Não achei o games.json' };
}

/* ------------------------------------------------------------------ */
/* Achar a unidade externa pelo nome (label), não pela letra           */
/* ------------------------------------------------------------------ */
function run(cmd, args, timeout = 9000) {
  return new Promise((resolve) => {
    execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 1 << 20 },
      (err, stdout) => resolve(err ? null : stdout));
  });
}

async function listDrives() {
  if (process.platform !== 'win32') return [];
  let out = await run('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command',
    'Get-CimInstance Win32_LogicalDisk | Select-Object DeviceID,VolumeName | ConvertTo-Json -Compress'
  ]);
  if (out) {
    try {
      let j = JSON.parse(out);
      if (!Array.isArray(j)) j = [j];
      return j.map((d) => ({ letter: d.DeviceID, label: d.VolumeName || '' }));
    } catch (_) { /* cai pro wmic */ }
  }
  out = await run('wmic', ['logicaldisk', 'get', 'deviceid,volumename', '/format:csv']);
  if (out) {
    return out.split(/\r?\n/).map((l) => l.trim().split(',')).filter((c) => c.length >= 3 && /^[A-Za-z]:$/.test(c[1]))
      .map((c) => ({ letter: c[1], label: c[2] || '' }));
  }
  return [];
}

async function findDriveRoot(label) {
  if (process.env.GAMEHUB_ROOT) return process.env.GAMEHUB_ROOT; // modo teste
  const drives = await listDrives();
  const d = drives.find((x) => x.label.trim().toLowerCase() === String(label).trim().toLowerCase());
  return d ? d.letter + '\\' : null;
}

function fromDrive(p) {
  if (!p) return null;
  if (/^[a-zA-Z]:[\\/]/.test(p)) return p; // caminho absoluto direto
  if (process.platform !== 'win32' && path.isAbsolute(p)) return p; // (só pra testes fora do Windows)
  return path.join(driveRoot || '', p.replace(/^[\\/]+/, ''));
}

function resolveRom(game, con) {
  if (!game.rom) return null;
  if (/^[a-zA-Z]:[\\/]/.test(game.rom)) return game.rom;
  if (/^[\\/]/.test(game.rom)) return fromDrive(game.rom);       // "/Games/..." = a partir da raiz do pendrive
  return path.join(fromDrive(con.romDir) || '', game.rom);        // relativo à pasta de ROMs do console
}

function slug(s) {
  return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/* ------------------------------------------------------------------ */
/* Capas                                                               */
/* ------------------------------------------------------------------ */
const EXTS = ['png', 'jpg', 'jpeg', 'webp'];

// Pasta onde ficam as coisas suas (save.json, covers): ao lado do games.json
function dataDir() {
  if (configPath && !configPath.includes('.asar')) return path.dirname(configPath);
  return app.getPath('userData');
}

function coversDir() {
  return path.join(dataDir(), 'covers');
}

/* ------------------------------------------------------------------ */
/* save.json: configurações e progresso (jogadas, lacrado, zerado...)   */
/* ------------------------------------------------------------------ */
const SAVE_DEFAULT = () => ({
  version: 1,
  settings: {
    sound: true,
    volume: 0.7,
    soundPack: 'console',
    fullscreen: null,      // null = segue o games.json
    viewMode: 'wheel',
    scene: 'default',
    liveScreen: true,      // Tela Viva ao encaixar o jogo
    dayCycle: false,       // luz muda com a hora do PC
    weather: 'none',       // none | rain | dust
    deskPos: {},           // posições dos cartuchos na Mesa do Colecionador
    // --- assistente de primeira execução ---
    onboardingDone: false,
    storage: 'local',      // 'local' (pasta normal do PC) | 'external' (pendrive/HD externo achado pelo nome)
    driveLabel: '',        // nome (label) do volume externo
    emulatorsDir: '',      // pasta que contém os emuladores
    romsDir: '',           // pasta principal das ROMs (com uma subpasta por console)
    romDirs: {},           // pastas separadas por console (opcional): { gba: "D:\\ROMs\\GBA" }
    emulatorExes: {}       // .exe escolhido à mão por emulador: { dolphin: "D:\\...\\Dolphin.exe" }
  },
  consoles: {},            // chave do console -> { shell, btn, led, hinge, stickers: [...] }
  emulators: {},           // id do emulador -> { fullscreen, extraArgs }
  games: {}                // id -> { plays, lastPlayed, opened, completed }
});

let save = null;
let saveTimer = null;

function savePath() { return path.join(dataDir(), 'save.json'); }

function loadSave() {
  if (save) return save;
  save = SAVE_DEFAULT();
  try {
    const raw = JSON.parse(fs.readFileSync(savePath(), 'utf8').replace(/^\uFEFF/, ''));
    save.settings = Object.assign(save.settings, raw.settings || {});
    save.games = raw.games || {};
    save.consoles = raw.consoles || {};
    save.emulators = raw.emulators || {};
  } catch (_) { /* primeira vez ou arquivo ilegível: começa do zero */ }
  return save;
}

function writeSaveNow() {
  clearTimeout(saveTimer);
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    fs.writeFileSync(savePath(), JSON.stringify(loadSave(), null, 2));
    return true;
  } catch (_) { return false; }
}

function writeSaveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(dataDir(), { recursive: true });
      fs.writeFileSync(savePath(), JSON.stringify(save, null, 2));
    } catch (_) { /* pasta sem permissão de escrita */ }
  }, 300);
}

function patchSave(patch) {
  const s = loadSave();
  if (patch && patch.settings) Object.assign(s.settings, patch.settings);
  if (patch && patch.games) {
    for (const [id, v] of Object.entries(patch.games)) s.games[id] = Object.assign(s.games[id] || {}, v);
  }
  if (patch && patch.consoles) {
    // cada console é trocado inteiro (null = voltar ao padrão)
    for (const [k, v] of Object.entries(patch.consoles)) {
      if (v === null) delete s.consoles[k]; else s.consoles[k] = v;
    }
  }
  if (patch && patch.emulators) {
    for (const [id, v] of Object.entries(patch.emulators)) s.emulators[id] = Object.assign(s.emulators[id] || {}, v);
  }
  writeSaveSoon();
  return s;
}

ipcMain.handle('patch-save', (_e, patch) => patchSave(patch));

function findCoverFile(id) {
  const dirs = [coversDir(), path.join(coversDir(), 'auto')];
  for (const d of dirs) {
    for (const e of EXTS) {
      const p = path.join(d, `${id}.${e}`);
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

function sanitizeLibretro(n) {
  return n.replace(/[&*/:`<>?\\|"]/g, '_');
}

function nameVariants(name) {
  const v1 = name;
  const v2 = v1.replace(/\s*\(Rev \d+\)/i, '');
  const v3 = v2.replace(/\s*\((?:[A-Z][a-z],?)+\)/g, '');
  return [...new Set([v1, v2, v3])];
}

function coverCandidates({ game, con }) {
  const list = [];
  if (game.coverUrl) list.push(game.coverUrl);
  const system = game.coverSystem || con.coverSystem;
  const name = game.coverName || (game.rom ? path.parse(game.rom).name : null);
  if (system && name) {
    const base = `https://thumbnails.libretro.com/${encodeURIComponent(system)}`;
    for (const kind of ['Named_Boxarts', 'Named_Titles']) {
      for (const n of nameVariants(name)) {
        list.push(`${base}/${kind}/${encodeURIComponent(sanitizeLibretro(n))}.png`);
      }
    }
  }
  return list;
}

function coverLog(line) {
  // Diário das tentativas de baixar capas (ajuda a descobrir nome errado / sem internet)
  try {
    fs.mkdirSync(coversDir(), { recursive: true });
    fs.appendFileSync(path.join(coversDir(), 'cover-log.txt'), `${new Date().toISOString()} ${line}\n`);
  } catch (_) { /* sem permissão de escrita, ignora */ }
}

async function download(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 15000);
    const r = await fetch(url, { signal: ac.signal, headers: { 'User-Agent': 'GameHub/0.1' } });
    clearTimeout(t);
    if (!r.ok) { coverLog(`HTTP ${r.status}  ${decodeURIComponent(url)}`); return null; }
    if (!(r.headers.get('content-type') || '').startsWith('image')) { coverLog(`NAO-IMAGEM  ${decodeURIComponent(url)}`); return null; }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length <= 1500) { coverLog(`MUITO-PEQUENO  ${decodeURIComponent(url)}`); return null; }
    coverLog(`OK  ${decodeURIComponent(url)}`);
    return buf;
  } catch (e) {
    coverLog(`ERRO ${e.cause && e.cause.code ? e.cause.code : e.message}  ${decodeURIComponent(url)}`);
    return null;
  }
}

function saveCover(id, buf) {
  try {
    const dir = path.join(coversDir(), 'auto');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `${id}.png`);
    fs.writeFileSync(file, buf);
    return pathToFileURL(file).href;
  } catch (_) { return null; }
}

async function getJson(url) {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 20000);
    const r = await fetch(url, {
      signal: ac.signal,
      headers: { 'User-Agent': 'GameHub/0.1', Accept: 'application/vnd.github+json' }
    });
    clearTimeout(t);
    if (!r.ok) { coverLog(`HTTP ${r.status}  ${url}`); return null; }
    return await r.json();
  } catch (e) {
    coverLog(`ERRO ${e.cause && e.cause.code ? e.cause.code : e.message}  ${url}`);
    return null;
  }
}

// Lista de arquivos do catálogo de capas de um console (baixa 1x e guarda 7 dias)
const indexCache = new Map();
function getIndex(system) {
  const repo = system.replace(/ /g, '_');
  if (indexCache.has(repo)) return indexCache.get(repo);
  const p = (async () => {
    const file = path.join(coversDir(), '_index', `${repo}.v2.json`);
    try {
      const st = fs.statSync(file);
      if (Date.now() - st.mtimeMs < 7 * 864e5) return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (_) { /* sem cache ainda */ }
    for (const branch of ['master', 'main']) {
      const j = await getJson(`https://api.github.com/repos/libretro-thumbnails/${repo}/git/trees/${branch}?recursive=1`);
      if (j && Array.isArray(j.tree)) {
        // ignora atalhos (symlinks, modo 120000): eles não são a imagem de verdade
        const files = j.tree.filter((t) => t.mode !== '120000').map((t) => t.path)
          .filter((x) => /^Named_(Boxarts|Titles)\/.+\.png$/i.test(x));
        const out = { repo, branch, files };
        coverLog(`INDICE ${repo}: ${files.length} arquivos (cortado=${!!j.truncated})`);
        try {
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, JSON.stringify(out));
        } catch (_) { /* tudo bem */ }
        return out;
      }
    }
    return null;
  })();
  indexCache.set(repo, p);
  p.then((v) => { if (!v) indexCache.delete(repo); });
  return p;
}

ipcMain.handle('get-cover', async (_e, baseId, variant) => {
  const entry = gamesById.get(baseId);
  if (!entry) return null;
  if (variant === 'art') {            // arte do CD/cartucho (não é a capa): só arquivo local covers\<id>-art.png
    const a = findCoverFile(`${baseId}-art`);
    if (a) return pathToFileURL(a).href;
    if (entry.game.artUrl && !coverMiss.has(`${baseId}-art`)) {
      const buf = await download(entry.game.artUrl);
      if (buf) { const u = saveCover(`${baseId}-art`, buf); if (u) return u; }
      coverMiss.add(`${baseId}-art`);
    }
    return null;
  }
  const jp = variant === 'jp' && !!(entry.game.coverNameJp || entry.game.coverUrlJp);
  const id = jp ? `${baseId}-jp` : baseId;      // capa japonesa fica guardada num arquivo à parte
  const local = findCoverFile(id);
  if (local) return pathToFileURL(local).href;
  if (coverMiss.has(id)) return null;
  const game = jp ? { ...entry.game, coverName: entry.game.coverNameJp, coverUrl: entry.game.coverUrlJp, title: entry.game.coverNameJp || entry.game.title, rom: null } : entry.game;
  const con = entry.con;

  // 1) link direto, se o games.json tiver "coverUrl"
  if (game.coverUrl) {
    const buf = await download(game.coverUrl);
    if (buf) { const u = saveCover(id, buf); if (u) return u; }
  }

  // 2) acha o arquivo certo na lista real do catálogo (pelo título)
  const system = game.coverSystem || con.coverSystem;
  if (system) {
    const idx = await getIndex(system);
    if (idx) {
      const names = [game.coverName, game.rom ? path.parse(game.rom).name : null, game.title].filter(Boolean);
      const ranked = rankFromIndex(idx.files, names, 4);
      if (!ranked.length) coverLog(`SEM-MATCH ${id} (${names.join(' | ')}) em ${idx.repo}`);
      for (const f of ranked) {
        const url = `https://raw.githubusercontent.com/libretro-thumbnails/${idx.repo}/${idx.branch}/` +
          f.split('/').map(encodeURIComponent).join('/');
        const buf = await download(url);
        if (buf) { const u = saveCover(id, buf); if (u) return u; }
      }
    }
  }

  // 3) último recurso: chutar o nome direto no thumbnails.libretro.com
  for (const url of coverCandidates({ game, con })) {
    const buf = await download(url);
    if (!buf) continue;
    const u = saveCover(id, buf);
    if (u) return u;
  }
  coverMiss.add(id);
  return null;
});

/* ------------------------------------------------------------------ */
/* Adesivos: coloque PNG/JPG/SVG/WEBP na pasta "stickers" (ao lado do   */
/* games.json) e eles aparecem na hora na aba Consoles.                 */
/* ------------------------------------------------------------------ */
function listStickers() {
  const dir = path.join(dataDir(), 'stickers');
  try {
    fs.mkdirSync(dir, { recursive: true });
    return fs.readdirSync(dir)
      .filter((f) => /\.(png|jpe?g|svg|webp|gif)$/i.test(f))
      .sort()
      .map((f) => ({ name: path.parse(f).name, url: pathToFileURL(path.join(dir, f)).href }));
  } catch (_) { return []; }
}

/* ------------------------------------------------------------------ */
/* Biblioteca                                                          */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Achar o .exe do emulador sozinho + reconhecer jogos nas pastas       */
/* ------------------------------------------------------------------ */
function findFile(dir, names, depth) {
  try {
    const ents = fs.readdirSync(dir, { withFileTypes: true });
    for (const e of ents) if (e.isFile() && names.includes(e.name.toLowerCase())) return path.join(dir, e.name);
    if (depth > 0) {
      for (const e of ents) {
        if (!e.isDirectory() || /^(node_modules|\.|\$)/i.test(e.name)) continue;
        const r = findFile(path.join(dir, e.name), names, depth - 1);
        if (r) return r;
      }
    }
  } catch (_) { /* pasta sumiu */ }
  return null;
}
const exeCache = new Map();
function resolveEmuExe(e) {
  if (!e) return null;
  const manual = e._id && settings.emulatorExes && settings.emulatorExes[e._id];
  if (manual) { const m = fromDrive(manual); if (m && fs.existsSync(m)) return m; }
  const direct = e.exe ? fromDrive(e.exe) : null;
  if (direct && fs.existsSync(direct)) return direct;
  const names = [].concat(e.exeName || []).map((x) => String(x).toLowerCase());
  if (names.length && settings.emulatorsDir) {
    const key = names.join('|');
    if (!exeCache.has(key)) exeCache.set(key, findFile(fromDrive(settings.emulatorsDir), names, 3));
    if (exeCache.get(key)) return exeCache.get(key);
  }
  return direct;
}

function listRoms(dir, exts, depth = 2, base = dir, out = []) {
  try {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.')) continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (depth > 0) listRoms(full, exts, depth - 1, base, out); }
      else if (exts.includes(path.extname(e.name).toLowerCase())) out.push({ rel: path.relative(base, full) });
    }
  } catch (_) { /* pasta não existe ainda */ }
  return out;
}

// junta os jogos do games.json com os que o app achou sozinho nas pastas de ROMs
function withScannedGames(cfg) {
  const games = (cfg.games || []).map((g) => ({ ...g }));
  if (settings.autoScan === false) return games;
  const taken = new Set(games.map((g) => g.id).filter(Boolean));
  for (const [key, c] of Object.entries(cfg.consoles || {})) {
    if (!c.romDir) continue;
    const dir = fromDrive(c.romDir);
    const exts = (c.extensions || EXT[c.art || key] || []).map((x) => String(x).toLowerCase());
    if (!exts.length) continue;
    const mine = games.filter((g) => g.console === key).map((g) => {
      const rp = resolveRom(g, c);
      return Object.assign(g, { _exists: !!rp && fs.existsSync(rp) });
    });
    const view = mine.map((g) => ({ title: g.title, coverName: g.coverName, rom: g.rom, romExists: g._exists, ref: g }));
    const { attach, add } = matchScanned(listRoms(dir, exts), view, c.scanIgnore || []);
    attach.forEach((a) => { a.game.ref.rom = a.rel; });
    add.forEach((a) => {
      let id = slug(a.title) || slug(a.rel);
      if (taken.has(id)) id = `${id}-${key}`;
      taken.add(id);
      games.push({ id, console: key, title: a.title, rom: a.rel, coverName: a.coverName, auto: true });
    });
  }
  games.forEach((g) => delete g._exists);
  userOverrides = Array.isArray(cfg.coverOverrides) ? cfg.coverOverrides : [];
  return applyOverrides(games);
}

// Arte pra jogos que o catálogo automático não acha (homebrew, hacks, nomes diferentes).
// Você pode somar os seus em games.json: "coverOverrides": [{ "match": "regex do nome", "coverUrl": "...", "artUrl": "..." }]
const BUILTIN_OVERRIDES = [];   // (versão pública: sem links embutidos; use "coverOverrides" no games.json)
let userOverrides = [];
function applyOverrides(games) {
  const all = [...userOverrides, ...BUILTIN_OVERRIDES];
  for (const g of games) {
    const hay = `${g.title || ''} ${g.coverName || ''} ${g.rom || ''}`;
    for (const o of all) {
      let re; try { re = new RegExp(o.match, 'i'); } catch (_) { continue; }
      if (!re.test(hay)) continue;
      for (const k of ['coverUrl', 'artUrl', 'coverName', 'coverUrlJp']) if (o[k] && !g[k]) g[k] = o[k];
      break;
    }
  }
  return games;
}

// cores reais de cartuchos que existiram (viram padrão; o resto fica cinza)
const AUTO_STYLES = [
  [/pok[eé]mon.*ruby/i, 'clear-red'], [/pok[eé]mon.*sapphire/i, 'clear-blue'], [/pok[eé]mon.*emerald/i, 'clear-green'],
  [/pok[eé]mon.*leaf ?green/i, 'clear-green'], [/pok[eé]mon.*fire ?red/i, 'clear-red'], [/radical ?red/i, 'black']
];

ipcMain.handle('get-library', async () => {
  const loaded = loadConfig();
  if (loaded.error) return { ok: false, reason: 'config-error', message: loaded.error };
  const cfg = loaded.cfg;
  configPath = loaded.path;
  // consoles/emuladores embutidos: se o seu games.json não tiver, entram sozinhos
  {
    cfg.consoles = cfg.consoles || {};
    cfg.emulators = cfg.emulators || {};
    const defC = {
      gba: { name: 'Game Boy Advance', short: 'GBA', art: 'gba', media: 'cart', emulator: 'mgba', accent: '#8f7bff', coverSystem: 'Nintendo - Game Boy Advance' },
      wiiu: { name: 'Wii U', short: 'WII U', art: 'wiiu', media: 'disc', emulator: 'cemu', accent: '#2fb8ff', coverSystem: 'Nintendo - Wii U' },
      ps1: { name: 'PlayStation', short: 'PS1', art: 'ps1', media: 'disc', emulator: 'duckstation', accent: '#5b8cff', coverSystem: 'Sony - PlayStation' }
    };
    const defE = {
      mgba: { name: 'mGBA', exeName: ['mGBA.exe', 'mgba-qt.exe'], args: ['{rom}'], fullscreenArgs: ['-f'] },
      cemu: { name: 'Cemu (Wii U)', exeName: ['Cemu.exe'], args: ['-g', '{rom}'], fullscreenArgs: ['-f'] },
      duckstation: { name: 'DuckStation', exeName: ['duckstation-qt-x64-ReleaseLTCG.exe', 'duckstation-qt-x64.exe', 'duckstation-qt.exe'], args: ['-batch', '--', '{rom}'], fullscreenArgs: ['-fullscreen'] }
    };
    Object.keys(defC).forEach((k) => { if (!cfg.consoles[k]) cfg.consoles[k] = defC[k]; });
    Object.keys(defE).forEach((k) => { if (!cfg.emulators[k]) cfg.emulators[k] = defE[k]; });
  }
  settings = Object.assign({
    driveLabel: '',
    closedMessage: '',
    fullscreen: false,
    autoScan: true
  }, cfg.settings || {});
  exeCache.clear();

  // --- escolhas do assistente de primeira execução (save.json) sobrescrevem o games.json ---
  configPath = loaded.path;
  save = null;
  const ss = loadSave().settings;
  if (!ss.onboardingDone) {
    return { ok: false, reason: 'onboarding' };
  }
  settings.driveLabel = ss.storage === 'external' ? String(ss.driveLabel || '').trim() : '';
  if (ss.emulatorsDir) settings.emulatorsDir = ss.emulatorsDir;
  settings.emulatorExes = ss.emulatorExes || {};
  Object.entries(cfg.emulators).forEach(([id, e]) => { e._id = id; });
  settings.closedMessage = settings.closedMessage || closedText(settings.driveLabel);

  driveRoot = '';
  if (settings.driveLabel) {
    driveRoot = await findDriveRoot(settings.driveLabel);
    if (!driveRoot) {
      return { ok: false, reason: 'drive-not-found', message: settings.closedMessage, label: settings.driveLabel };
    }
  }

  // pastas de ROMs: uma por console (escolhida à mão) ou subpasta da pasta principal
  for (const [key, c] of Object.entries(cfg.consoles || {})) {
    if (ss.romDirs && ss.romDirs[key]) c.romDir = ss.romDirs[key];
    else if (ss.romsDir) c.romDir = pickRomDir(ss.romsDir, key, c);
  }

  const emulators = cfg.emulators || {};
  const consoles = {};
  for (const [key, c] of Object.entries(cfg.consoles || {})) {
    consoles[key] = {
      name: c.name || key,
      short: c.short || key.toUpperCase(),
      art: c.art || key,
      media: c.media === 'disc' ? 'disc' : 'cart',
      romFolder: c.romDir ? path.basename(c.romDir) : '',
      accent: c.accent || '#7b5cff'
    };
  }

  gamesById.clear();
  const games = [];
  for (const g of withScannedGames(cfg)) {
    const con = (cfg.consoles || {})[g.console];
    if (!con || !g.title) continue;
    const id = g.id || slug(g.title);
    const emu = emulators[con.emulator] || {};
    const emuExe = resolveEmuExe(emu);
    const romPath = resolveRom(g, con);
    const romExists = !!romPath && fs.existsSync(romPath);
    const emuExists = !!emuExe && fs.existsSync(emuExe);
    gamesById.set(id, { game: g, con, emu, emuId: con.emulator, romPath, emuExe, id });
    const local = findCoverFile(id);
    games.push({
      id,
      title: g.title,
      console: g.console,
      romFile: romPath ? path.basename(romPath) : '(sem rom)',
      romExists,
      emuExists,
      emuName: emu.name || con.emulator || '?',
      hasJp: !!(g.coverNameJp || g.coverUrlJp),
      defaultStyle: g.defaultStyle || ((AUTO_STYLES.find(([re]) => re.test(g.title || '')) || [])[1]) || '',
      variants: Array.from(new Set([...(Array.isArray(g.variants) ? g.variants : []), ...((AUTO_STYLES.find(([re]) => re.test(g.title || '')) || [])[1] ? [(AUTO_STYLES.find(([re]) => re.test(g.title || '')) || [])[1]] : [])])),
      cover: local ? pathToFileURL(local).href : null
    });
  }

  emusCfg = emulators;
  const emuList = Object.entries(emulators).map(([eid, e]) => {
    const exe = resolveEmuExe(e);
    return {
      id: eid,
      name: e.name || eid,
      exe: exe || '(sem caminho)',
      exists: !!exe && fs.existsSync(exe),
      hasFullscreenArgs: Array.isArray(e.fullscreenArgs) && e.fullscreenArgs.length > 0,
      consoles: Object.entries(cfg.consoles || {}).filter(([, c]) => c.emulator === eid).map(([k]) => k)
    };
  });

  save = null; // relê do disco
  return { ok: true, settings, consoles, games, emulators: emuList, stickers: listStickers(), configPath, savePath: savePath(), save: loadSave() };
});

/* ------------------------------------------------------------------ */
/* Assistente de primeira execução                                      */
/* ------------------------------------------------------------------ */
const DEFAULT_ROM_FOLDERS = {
  gamecube: ['GameCube', 'GMC', 'GC'], '3ds': ['3DS'], ds: ['NDS', 'DS'], wiiu: ['WiiU', 'Wii U', 'WII_U'],
  n64: ['N64'], snes: ['SNES', 'SFC', 'Super Nintendo'], gba: ['GBA'], ps1: ['PS1', 'PSX', 'PlayStation']
};

function closedText(label) {
  return label ? `Unidade externa “${label}” não encontrada. Conecte o dispositivo e aguarde.` : 'Unidade de jogos não encontrada.';
}

// acha a subpasta do console dentro da pasta principal de ROMs (ignora maiúsculas/minúsculas)
function pickRomDir(root, key, con) {
  const names = [...(con && con.romFolder ? [con.romFolder] : []), ...(DEFAULT_ROM_FOLDERS[key] || [key.toUpperCase()])];
  let entries = [];
  try { entries = fs.readdirSync(fromDrive(root), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch (_) { /* pasta ainda não existe */ }
  for (const n of names) {
    const hit = entries.find((x) => x.toLowerCase() === n.toLowerCase());
    if (hit) return path.join(root, hit);
  }
  return path.join(root, names[0]);
}

ipcMain.handle('pick-folder', async (_e, opts = {}) => {
  const r = await dialog.showOpenDialog(win, { title: opts.title || 'Escolha uma pasta', defaultPath: opts.defaultPath || undefined, properties: ['openDirectory', 'createDirectory'] });
  return r.canceled || !r.filePaths.length ? null : r.filePaths[0];
});

ipcMain.handle('pick-file', async (_e, opts = {}) => {
  const r = await dialog.showOpenDialog(win, {
    title: opts.title || 'Escolha um arquivo', defaultPath: opts.defaultPath || undefined, properties: ['openFile'],
    filters: opts.filters || [{ name: 'Executável', extensions: ['exe'] }, { name: 'Todos os arquivos', extensions: ['*'] }]
  });
  return r.canceled || !r.filePaths.length ? null : r.filePaths[0];
});

ipcMain.handle('list-drives', async () => (await listDrives()).filter((d) => d.letter));

ipcMain.handle('onboarding-info', async () => {
  const loaded = loadConfig();
  if (loaded.error) return { error: loaded.error };
  configPath = loaded.path;
  save = null;
  const cfg = loaded.cfg;
  const s = loadSave().settings;
  // em "externo" os caminhos ficam relativos ao volume: mostra completos pro assistente
  let root = '';
  if (s.storage === 'external' && s.driveLabel) root = (await findDriveRoot(s.driveLabel)) || '';
  const abs = (x) => (x && root && !/^[a-zA-Z]:[\\/]/.test(x) ? path.join(root, x) : x || '');
  const absMap = (o) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, abs(v)]));
  return {
    settings: { onboardingDone: !!s.onboardingDone, storage: s.storage || 'local', driveLabel: s.driveLabel || '', emulatorsDir: abs(s.emulatorsDir), romsDir: abs(s.romsDir), romDirs: absMap(s.romDirs), emulatorExes: absMap(s.emulatorExes) },
    consoles: Object.entries(cfg.consoles || {}).map(([key, c]) => ({ key, name: c.name || key })),
    emulators: Object.entries(cfg.emulators || {}).map(([id, e]) => ({ id, name: e.name || id })),
    platform: process.platform
  };
});

// mostra o que o app já achou com as pastas escolhidas (emuladores e quantidade de ROMs por console)
ipcMain.handle('onboarding-preview', async (_e, p = {}) => {
  const loaded = loadConfig();
  if (loaded.error) return { error: loaded.error };
  const cfg = loaded.cfg;
  const emus = Object.entries(cfg.emulators || {}).map(([id, e]) => {
    const manual = p.emulatorExes && p.emulatorExes[id];
    let exe = manual && fs.existsSync(manual) ? manual : null;
    const names = [].concat(e.exeName || []).map((x) => String(x).toLowerCase());
    if (!exe && p.emulatorsDir && names.length) exe = findFile(p.emulatorsDir, names, 3);
    return { id, name: e.name || id, exe: exe || null };
  });
  const cons = Object.entries(cfg.consoles || {}).map(([key, c]) => {
    const dir = (p.romDirs && p.romDirs[key]) || (p.romsDir ? pickRomDir(p.romsDir, key, c) : null);
    const exts = (c.extensions || EXT[c.art || key] || []).map((x) => String(x).toLowerCase());
    return { key, name: c.name || key, dir, count: dir && exts.length ? listRoms(dir, exts).length : 0 };
  });
  let label = null;
  const any = p.emulatorsDir || p.romsDir;
  if (any && /^[a-zA-Z]:/.test(any)) {
    const d = (await listDrives()).find((x) => x.letter.toLowerCase() === any.slice(0, 2).toLowerCase());
    label = d ? d.label : null;
  }
  return { emulators: emus, consoles: cons, driveLabel: label };
});

// grava as escolhas. Em "externo", os caminhos ficam relativos ao volume (a letra do drive pode mudar)
ipcMain.handle('onboarding-save', async (_e, p = {}) => {
  const external = p.storage === 'external';
  const label = external ? String(p.driveLabel || '').trim() : '';
  const letter = external ? ((p.driveLetter || [p.emulatorsDir, p.romsDir].find((x) => /^[a-zA-Z]:/.test(x || '')) || '').slice(0, 2) || null) : null;
  const rel = (x) => {
    if (!x) return '';
    if (letter && x.slice(0, 2).toLowerCase() === letter.toLowerCase()) return x.slice(2).replace(/^[\\/]+/, '');
    return x;
  };
  const relMap = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v).map(([k, v]) => [k, rel(v)]));
  const settingsPatch = p.skip
    ? { onboardingDone: true }
    : { onboardingDone: true, storage: external ? 'external' : 'local', driveLabel: label, emulatorsDir: rel(p.emulatorsDir), romsDir: rel(p.romsDir), romDirs: relMap(p.romDirs), emulatorExes: relMap(p.emulatorExes) };
  patchSave({ settings: settingsPatch });
  // objetos inteiros (Object.assign não apaga chaves antigas)
  if (!p.skip) { const s = loadSave().settings; s.romDirs = settingsPatch.romDirs; s.emulatorExes = settingsPatch.emulatorExes; }
  return { ok: writeSaveNow() };
});

/* ------------------------------------------------------------------ */
/* Lançar emulador                                                     */
/* ------------------------------------------------------------------ */
function minimizeHub() {
  if (!win) return;
  wasFullScreen = win.isFullScreen();
  win.minimize();
}

function restoreHub() {
  if (!win) return;
  win.restore();
  win.show();
  win.focus();
  if (wasFullScreen) win.setFullScreen(true);
}

function splitArgs(str) {
  const out = [];
  const re = /"([^"]*)"|(\S+)/g;
  let m;
  while ((m = re.exec(String(str || '')))) out.push(m[1] !== undefined ? m[1] : m[2]);
  return out;
}

function spawnEmu(exe, args, cwd, startedAt, onSpawn) {
  return new Promise((resolve) => {
    let settled = false;
    const c = spawn(exe, args, { cwd, stdio: 'ignore', windowsHide: false });
    c.once('error', (err) => {
      child = null;
      if (!settled) { settled = true; resolve({ ok: false, error: `Não consegui abrir o emulador: ${err.message}` }); }
    });
    c.once('spawn', () => {
      child = c;
      settled = true;
      if (onSpawn) onSpawn();
      resolve({ ok: true });
      if (settings.minimizeOnLaunch === true) setTimeout(minimizeHub, 400);
    });
    c.once('exit', (code) => {
      child = null;
      const quick = Date.now() - startedAt < 3500 && !!code;
      restoreHub();
      if (win && !win.isDestroyed()) win.webContents.send('emulator-exit', { code, quick });
    });
  });
}

// argumentos extras do usuário + tela cheia, definidos na aba "Emuladores"
function userEmuArgs(emuId, emu) {
  const o = (loadSave().emulators || {})[emuId] || {};
  const pre = [];
  if (o.fullscreen && Array.isArray(emu.fullscreenArgs)) pre.push(...emu.fullscreenArgs.map(String));
  if (o.extraArgs) pre.push(...splitArgs(o.extraArgs));
  return pre;
}

/* Alguns emuladores (melonDS) não abrem ROM com acento no caminho (ç, ã...).
 * Solução: cria uma "junção" de pasta sem acento (mklink /J, não precisa de admin)
 * apontando pra pasta das ROMs e passa o caminho por ela. */
const isAscii = (t) => !/[^\x00-\x7F]/.test(t);
function asciiAlias(romPath) {
  if (process.platform !== 'win32' || isAscii(romPath)) return romPath;
  const dir = path.dirname(romPath);
  const bases = [path.join(os.tmpdir(), 'EstacaoDaEmulacao'), 'C:\\Users\\Public\\EstacaoDaEmulacao', 'C:\\EstacaoDaEmulacao'].filter(isAscii);
  const name = 'r' + crypto.createHash('md5').update(dir.toLowerCase()).digest('hex').slice(0, 8);
  for (const base of bases) {
    try {
      fs.mkdirSync(base, { recursive: true });
      const alias = path.join(base, name);
      try { fs.rmdirSync(alias); } catch (_) { /* não existia */ }
      execFileSync('cmd.exe', ['/c', 'mklink', '/J', alias, dir], { stdio: 'ignore', windowsHide: true });
      const out = path.join(alias, path.basename(romPath));
      if (fs.existsSync(out)) return out;
    } catch (_) { /* tenta a próxima pasta */ }
  }
  return romPath;
}

function launchLog(msg) {
  try {
    fs.mkdirSync(dataDir(), { recursive: true });
    fs.appendFileSync(path.join(dataDir(), 'launch-log.txt'), `[${new Date().toLocaleString('pt-BR')}] ${msg}\n`);
  } catch (_) { /* ok */ }
}

ipcMain.handle('launch', async (_e, id) => {
  if (child) return { ok: false, error: 'Já tem um emulador rodando.' };
  const entry = gamesById.get(id);
  if (!entry) return { ok: false, error: 'Jogo não encontrado na biblioteca.' };
  const { game, emu, emuId, romPath, emuExe } = entry;

  if (driveRoot && !fs.existsSync(driveRoot)) {
    return { ok: false, error: settings.closedMessage || closedText(settings.driveLabel) };
  }
  if (!emuExe || !fs.existsSync(emuExe)) return { ok: false, error: `Emulador não encontrado: ${emuExe}` };
  if (!romPath || !fs.existsSync(romPath)) return { ok: false, error: `ROM não encontrada: ${romPath}` };

  const tpl = Array.isArray(game.args) ? game.args : (Array.isArray(emu.args) ? emu.args : ['{rom}']);
  const romArg = emu.asciiPath ? asciiAlias(romPath) : romPath;
  const args = [...userEmuArgs(emuId, emu), ...tpl.map((a) => String(a).replace(/\{rom\}/g, romArg))];
  launchLog(`${emuExe} ${args.map((a) => JSON.stringify(a)).join(' ')}${romArg !== romPath ? '  (caminho sem acento)' : ''}`);
  const cwd = emu.cwd ? fromDrive(emu.cwd) : path.dirname(emuExe);

  return spawnEmu(emuExe, args, cwd, Date.now(), () => {
    const prev = loadSave().games[id] || {};
    patchSave({ games: { [id]: { plays: (prev.plays || 0) + 1, lastPlayed: new Date().toISOString(), opened: true } } });
  });
});

// abre o emulador "puro" (sem jogo) pra mexer nas configurações dele
ipcMain.handle('open-emulator', async (_e, emuId) => {
  if (child) return { ok: false, error: 'Já tem um emulador rodando.' };
  const emu = emusCfg[emuId];
  const exe = resolveEmuExe(emu);
  if (!exe || !fs.existsSync(exe)) return { ok: false, error: `Emulador não encontrado: ${exe}` };
  const cwd = emu.cwd ? fromDrive(emu.cwd) : path.dirname(exe);
  return spawnEmu(exe, [], cwd, Date.now(), null);
});

ipcMain.on('reveal-emulator', (_e, emuId) => {
  const emu = emusCfg[emuId];
  const exe = resolveEmuExe(emu);
  if (exe && fs.existsSync(exe)) shell.showItemInFolder(exe);
});
ipcMain.handle('list-stickers', () => listStickers());
ipcMain.on('open-stickers', () => {
  const dir = path.join(dataDir(), 'stickers');
  try { fs.mkdirSync(dir, { recursive: true }); } catch (_) { /* ok */ }
  shell.openPath(dir);
});

/* ------------------------------------------------------------------ */
/* Janela                                                              */
/* ------------------------------------------------------------------ */
ipcMain.on('quit', () => app.quit());
ipcMain.on('toggle-fullscreen', () => { if (win) win.setFullScreen(!win.isFullScreen()); });
ipcMain.on('set-fullscreen', (_e, on) => { if (win) win.setFullScreen(!!on); });
ipcMain.on('open-config', () => { if (configPath) shell.showItemInFolder(configPath); });

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1000,
    minHeight: 640,
    backgroundColor: '#07080c',
    autoHideMenuBar: true,
    title: 'Estação da Emulação',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.setMenuBarVisibility(false);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    ensureConfigBesideExe();
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
