// Casamento de títulos com a lista de arquivos do catálogo libretro-thumbnails.
// Módulo puro (sem Electron) pra dar pra testar.

function normTitle(s) {
  s = String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  s = s.replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ');
  return s.split(/[^a-z0-9]+/).filter((t) => t && t !== 'the').join('');
}

function regionScore(name) {
  let s = 0;
  if (/\(USA\b/.test(name)) s += 30;
  else if (/\(World\)/.test(name)) s += 25;
  else if (/\(Europe\)/.test(name)) s += 10;
  if (/\((Beta|Demo|Proto|Sample|Unl|Kiosk|Promo)/i.test(name)) s -= 50;
  return s - name.length * 0.01;
}

// files: ["Named_Boxarts/Nome (USA).png", ...]; names: títulos candidatos do jogo
// Devolve os melhores arquivos, em ordem (pra tentar o próximo se o primeiro falhar).
function rankFromIndex(files, names, limit = 4) {
  const out = [];
  for (const kind of ['Named_Boxarts', 'Named_Titles']) {
    const prefix = kind + '/';
    for (const n of names) {
      const key = normTitle(n);
      if (!key) continue;
      const hits = [];
      for (const f of files) {
        if (!f.startsWith(prefix)) continue;
        const base = f.slice(prefix.length, -4);
        if (normTitle(base) !== key) continue;
        hits.push([regionScore(base), f]);
      }
      hits.sort((a, b) => b[0] - a[0]);
      for (const h of hits) if (!out.includes(h[1])) out.push(h[1]);
      if (out.length >= limit) return out.slice(0, limit);
    }
  }
  return out;
}

function pickFromIndex(files, names) {
  return rankFromIndex(files, names, 1)[0] || null;
}

module.exports = { normTitle, pickFromIndex, rankFromIndex };
