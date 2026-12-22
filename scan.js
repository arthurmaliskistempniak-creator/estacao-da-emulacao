// Reconhecimento automático de jogos: transforma nomes de arquivo em títulos
// e decide o que é jogo novo, o que já está no games.json e o que completa um jogo "sem ROM".
// Módulo puro (sem Electron) pra dar pra testar.
const { normTitle } = require('./covers');

const EXT = {
  gamecube: ['.iso', '.gcm', '.rvz', '.ciso', '.gcz', '.wbfs'],
  '3ds': ['.cci', '.3ds', '.cia', '.3dsx', '.cxi'],
  ds: ['.nds', '.dsi'],
  wiiu: ['.wua', '.wud', '.wux', '.rpx'],
  n64: ['.z64', '.n64', '.v64'],
  snes: ['.sfc', '.smc', '.fig', '.swc'],
  ps1: ['.cue', '.chd', '.pbp', '.m3u', '.iso'],
  nes: ['.nes'], gba: ['.gba'], gb: ['.gb', '.gbc'], genesis: ['.md', '.gen', '.smd']
};
const ALL_EXT = /\.(wua|wud|wux|rpx|iso|gcm|rvz|ciso|gcz|wbfs|cci|3ds|cia|3dsx|cxi|nds|dsi|z64|n64|v64|sfc|smc|fig|swc|nes|gba|gbc|gb|md|gen|smd|cue|chd|pbp|m3u)$/i;

function stripExt(name) {
  let n = String(name);
  for (;;) { const m = n.match(ALL_EXT); if (!m) return n; n = n.slice(0, -m[0].length); }
}

function cleanTitle(file) {
  let t = stripExt(file).replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').replace(/_/g, ' ').trim();
  if (!/\s/.test(t)) t = t.replace(/[.\-]+/g, ' ');                 // "zelda3-3ds-v4" -> "zelda3 3ds v4"
  const fixThe = (p) => p.trim().replace(/^(.*),\s*The$/i, 'The $1');
  const parts = t.split(/\s+-\s+/).map(fixThe);
  t = parts.join(': ').replace(/\s+/g, ' ').trim();
  if (t === t.toLowerCase()) t = t.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return t;
}

// files: [{ rel: "sub/Nome.ext" }], existing: jogos do games.json desse console (com .romPath e .romExists já resolvidos)
function matchScanned(files, existing, ignore = []) {
  const have = new Set(existing.filter((g) => g.rom).map((g) => String(g.rom).split(/[\\/]/).pop().toLowerCase()));
  const ign = ignore.map((x) => String(x).toLowerCase());
  const attach = [];   // { game, rel }  (jogos sem ROM que ganharam arquivo)
  const add = [];      // { title, rel, coverName }
  const seen = new Set();
  const pending = existing.filter((g) => !g.rom || !g.romExists);
  for (const f of files) {
    const base = f.rel.split(/[\\/]/).pop();
    const lb = base.toLowerCase();
    if (have.has(lb) || ign.some((x) => lb === x || lb.startsWith(x))) continue;
    const title = cleanTitle(base);
    const key = normTitle(title);
    if (!key || seen.has(key)) continue;
    const ph = pending.find((g) => !attach.some((a) => a.game === g) &&
      (normTitle(g.title) === key || normTitle(g.coverName || '') === key));
    if (ph) { attach.push({ game: ph, rel: f.rel }); seen.add(key); continue; }
    if (existing.some((g) => normTitle(g.title) === key)) continue;
    seen.add(key);
    add.push({ title, rel: f.rel, coverName: stripExt(base) });
  }
  add.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  return { attach, add };
}

module.exports = { EXT, stripExt, cleanTitle, matchScanned };
