/* Desenhos (SVG) dos consoles.
 * Cada console tem:
 *  vb    -> [largura, altura] do viewBox
 *  slot  -> onde o cartucho entra (fração da largura/altura do SVG)
 *  slotW -> largura do cartucho já encaixado (em unidades do viewBox)
 *  well  -> (só discos) elipse onde o disco pousa
 *  base  -> SVG principal; lid -> SVG da tampa (só GameCube)
 * Para adicionar um console novo: copie um desses blocos, mude as cores/formas
 * e use o nome dele em "art" no games.json.
 */
window.ART = {};

/* ---------------------------- Nintendo 3DS ---------------------------- */
window.ART['3ds'] = {
  vb: [270, 300],
  slot: { x: 0.5, y: 6 / 300 },
  slotW: 100,
  screen: { x: 51, y: 29, w: 168, h: 101 },
  defaultShell: '#31343d',
  defaultHinge: '#38b6ff',
  base: `
<svg class="base" viewBox="0 0 270 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="n3s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <linearGradient id="n3g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="n3c"><rect x="51" y="29" width="168" height="101" rx="3"/></clipPath>
  </defs>
  <!-- metade de cima -->
  <rect x="10" y="6" width="250" height="138" rx="18" fill="url(#n3s)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <rect x="95" y="6" width="80" height="5" rx="2.5" fill="#050608"/>
  <rect x="44" y="22" width="182" height="114" rx="8" fill="#07080b"/>
  <rect class="screen" x="51" y="29" width="168" height="101" rx="3"/>
  <image class="scr-img" x="51" y="29" width="168" height="101" preserveAspectRatio="xMidYMid slice" clip-path="url(#n3c)"/>
  <rect x="51" y="29" width="168" height="101" rx="3" fill="url(#n3g)"/>
  <g fill="#0a0b0e">
    <circle cx="27" cy="70" r="2"/><circle cx="27" cy="78" r="2"/><circle cx="27" cy="86" r="2"/>
    <circle cx="243" cy="70" r="2"/><circle cx="243" cy="78" r="2"/><circle cx="243" cy="86" r="2"/>
  </g>
  <circle cx="135" cy="17" r="2.4" fill="#0d0e12" stroke="#33363f"/>
  <!-- dobradiça -->
  <rect x="28" y="142" width="214" height="12" rx="5" fill="#15161a" stroke="#2b2d34"/>
  <rect class="hinge-led" x="34" y="146" width="202" height="3" rx="1.5"/>
  <!-- metade de baixo -->
  <rect x="10" y="150" width="250" height="144" rx="20" fill="url(#n3s)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <rect x="58" y="167" width="154" height="116" rx="8" fill="#07080b"/>
  <rect class="screen" x="64" y="172" width="142" height="106" rx="3"/>
  <rect x="64" y="172" width="142" height="106" rx="3" fill="url(#n3g)"/>
  <!-- circle pad e direcional -->
  <circle cx="34" cy="190" r="13" fill="#0e0f13" style="stroke:var(--btn-line)"/><circle cx="34" cy="190" r="8" style="fill:var(--btn)"/>
  <path d="M29 226h10v8h8v10h-8v8H29v-8h-8v-10h8z" fill="#0e0f13" style="stroke:var(--btn-line)" transform="translate(0,-1)"/>
  <!-- ABXY -->
  <g class="btns">
    <circle cx="251" cy="226" r="6.5"/><circle cx="236" cy="241" r="6.5"/>
    <circle cx="236" cy="211" r="6.5"/><circle cx="221" cy="226" r="6.5"/>
  </g>
  <rect class="btnf" x="224" y="262" width="24" height="5" rx="2.5"/>
  <rect class="btnf" x="127" y="287" width="16" height="4" rx="2"/>
  <circle class="led" cx="22" cy="160" r="2.6"/>
  <g class="stickers"></g>
</svg>`
};

/* ----------------------------- Nintendo DS ----------------------------- */
window.ART['ds'] = {
  vb: [235, 300],
  slot: { x: 0.5, y: 6 / 300 },
  slotW: 96,
  screen: { x: 65, y: 38, w: 105, h: 79 },
  defaultShell: '#d5d9e0',
  defaultHinge: '#4db5ff',
  base: `
<svg class="base" viewBox="0 0 235 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ndS" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <linearGradient id="ndG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="ndC"><rect x="65" y="38" width="105" height="79" rx="2"/></clipPath>
  </defs>
  <rect x="5" y="6" width="225" height="134" rx="18" fill="url(#ndS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <rect x="77" y="6" width="80" height="5" rx="2.5" fill="#4a4f58"/>
  <rect x="57" y="30" width="121" height="95" rx="6" fill="#0b0c10"/>
  <rect class="screen" x="65" y="38" width="105" height="79" rx="2"/>
  <image class="scr-img" x="65" y="38" width="105" height="79" preserveAspectRatio="xMidYMid slice" clip-path="url(#ndC)"/>
  <rect x="65" y="38" width="105" height="79" rx="2" fill="url(#ndG)"/>
  <g fill="#6c727c">
    <circle cx="31" cy="70" r="2"/><circle cx="31" cy="78" r="2"/><circle cx="31" cy="86" r="2"/>
    <circle cx="204" cy="70" r="2"/><circle cx="204" cy="78" r="2"/><circle cx="204" cy="86" r="2"/>
  </g>
  <rect x="20" y="138" width="195" height="12" rx="5" style="fill:var(--c-lo);stroke:var(--c-stroke)"/>
  <rect class="hinge-led" x="26" y="142" width="183" height="3" rx="1.5"/>
  <rect x="5" y="146" width="225" height="148" rx="20" fill="url(#ndS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <rect x="57" y="158" width="121" height="95" rx="6" fill="#0b0c10"/>
  <rect class="screen" x="65" y="166" width="105" height="79" rx="2"/>
  <rect x="65" y="166" width="105" height="79" rx="2" fill="url(#ndG)"/>
  <!-- direcional -->
  <path d="M26 192h8v7h7v8h-7v7h-8v-7h-7v-8h7z" style="fill:var(--btn);stroke:var(--btn-line)" transform="translate(0,2)"/>
  <!-- ABXY -->
  <g class="btns">
    <circle cx="208" cy="204" r="5.5"/><circle cx="196" cy="216" r="5.5"/>
    <circle cx="196" cy="192" r="5.5"/><circle cx="184" cy="204" r="5.5"/>
  </g>
  <rect class="btnf" x="190" y="244" width="22" height="5" rx="2.5"/>
  <rect class="btnf" x="190" y="254" width="22" height="5" rx="2.5"/>
  <circle class="led" cx="30" cy="160" r="2.6"/>
  <g class="stickers"></g>
</svg>`
};

/* ------------------------------ GameCube ------------------------------- */
window.ART['gamecube'] = {
  vb: [440, 300],
  slot: { x: 0.5, y: 0.3 },
  slotW: 120,
  well: { cx: 220, cy: 134, rx: 122, ry: 31 },
  defaultShell: '#6c59e2',
  defaultHinge: '#9d8cff',
  base: `
<svg class="base" viewBox="0 0 440 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ngT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
    <linearGradient id="ngF" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-mid)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <radialGradient id="ngW" cx=".5" cy=".4" r=".7">
      <stop offset="0" style="stop-color:var(--c-blk)"/><stop offset="1" style="stop-color:var(--c-dk)"/>
    </radialGradient>
  </defs>
  <!-- alça -->
  <path d="M96 94 C96 42 122 24 162 24 L278 24 C318 24 344 42 344 94" fill="none" style="stroke:var(--c-lo)" stroke-width="18" stroke-linecap="round"/>
  <path class="hinge-led gc" d="M104 92 C104 48 126 32 162 32 L278 32 C314 32 336 48 336 92" fill="none" stroke-width="3" stroke-linecap="round"/>
  <!-- tampo -->
  <path d="M110 92 H330 Q344 92 350 104 L410 168 Q416 176 406 176 H34 Q24 176 30 168 L90 104 Q96 92 110 92 Z"
        fill="url(#ngT)" style="stroke:var(--c-stroke)" stroke-opacity=".6"/>
  <ellipse cx="220" cy="134" rx="122" ry="31" fill="url(#ngW)" style="stroke:var(--c-dk)" stroke-width="2"/>
  <ellipse cx="220" cy="134" rx="110" ry="26" fill="none" stroke="#fff" stroke-opacity=".07"/>
  <rect x="338" y="150" width="44" height="9" rx="4.5" style="fill:var(--c-stroke)" opacity=".85"/>
  <!-- frente -->
  <rect x="22" y="172" width="396" height="118" rx="14" fill="url(#ngF)" style="stroke:var(--c-stroke)" stroke-opacity=".5"/>
  <circle cx="52" cy="204" r="10" style="fill:var(--c-dk);stroke:var(--c-stroke)"/><circle class="led" cx="52" cy="204" r="4"/>
  <circle cx="84" cy="204" r="6" style="fill:var(--c-dk);stroke:var(--c-stroke)"/>
  <g class="gcports">
    <rect x="86" y="240" width="56" height="32" rx="7"/><rect x="156" y="240" width="56" height="32" rx="7"/>
    <rect x="228" y="240" width="56" height="32" rx="7"/><rect x="298" y="240" width="56" height="32" rx="7"/>
  </g>
  <g style="fill:var(--c-blk)">
    <rect x="96" y="250" width="36" height="12" rx="3"/><rect x="166" y="250" width="36" height="12" rx="3"/>
    <rect x="238" y="250" width="36" height="12" rx="3"/><rect x="308" y="250" width="36" height="12" rx="3"/>
  </g>
  <g class="stickers"></g>
</svg>`,
  lid: `
<svg class="lid" viewBox="0 0 440 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ngL" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
  </defs>
  <g class="lidshape">
    <ellipse cx="220" cy="134" rx="131" ry="35" fill="url(#ngL)" style="stroke:var(--c-stroke)" stroke-opacity=".7"/>
    <ellipse cx="220" cy="134" rx="100" ry="24" fill="none" stroke="#fff" stroke-opacity=".2"/>
    <ellipse cx="220" cy="134" rx="22" ry="6" fill="#fff" fill-opacity=".28"/>
  </g>
</svg>`
};


/* ------------------------------ Nintendo 64 ------------------------------ */
/* "rear" = topo com o slot (fica ATRÁS do cartucho); "base" = frente (fica NA FRENTE) */
window.ART['n64'] = {
  vb: [340, 250],
  slot: { x: 0.5, y: 76 / 250 },
  slotW: 120,
  defaultShell: '#5a5d66',
  defaultHinge: '#35c26b',
  rear: `
<svg class="rear" viewBox="0 0 340 250" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="n64t" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
  </defs>
  <path d="M86 22 H254 Q268 22 276 36 L308 80 H32 L64 36 Q72 22 86 22Z" fill="url(#n64t)" style="stroke:var(--c-stroke)" stroke-width="1.2" stroke-linejoin="round"/>
  <!-- tampa traseira (Expansion Pak) com grade -->
  <rect x="104" y="28" width="132" height="15" rx="3" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".6"/>
  <g style="stroke:var(--c-vdk)" stroke-width="2" opacity=".8"><line x1="112" y1="31" x2="112" y2="40"/><line x1="122" y1="31" x2="122" y2="40"/><line x1="132" y1="31" x2="132" y2="40"/><line x1="142" y1="31" x2="142" y2="40"/><line x1="152" y1="31" x2="152" y2="40"/><line x1="162" y1="31" x2="162" y2="40"/><line x1="172" y1="31" x2="172" y2="40"/><line x1="182" y1="31" x2="182" y2="40"/><line x1="192" y1="31" x2="192" y2="40"/><line x1="202" y1="31" x2="202" y2="40"/><line x1="212" y1="31" x2="212" y2="40"/><line x1="222" y1="31" x2="222" y2="40"/><line x1="230" y1="31" x2="230" y2="40"/></g>
  <!-- boca do slot do cartucho -->
  <path d="M110 52 H230 L240 80 H100Z" fill="#05060a"/>
  <path d="M122 58 H218 L224 78 H116Z" fill="#0d0e14"/>
</svg>`,
  base: `
<svg class="base" viewBox="0 0 340 250" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="n64f" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-mid)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <radialGradient id="n64p" cx=".4" cy=".35" r=".8">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </radialGradient>
  </defs>
  <!-- frente com laterais levemente abertas -->
  <path d="M32 80 H308 L322 206 Q324 238 292 238 H48 Q16 238 18 206Z" fill="url(#n64f)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <path d="M40 84 H300" style="stroke:var(--c-hi)" stroke-width="2" opacity=".5"/>
  <!-- moldura do slot -->
  <path d="M98 80 H242 L254 104 H86Z" style="fill:var(--c-dk)" opacity=".75"/>
  <rect class="hinge-led" x="96" y="107" width="148" height="3" rx="1.5"/>
  <!-- botões: power (esquerda) e reset (direita) -->
  <rect x="44" y="92" width="54" height="24" rx="12" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".8"/>
  <rect x="50" y="95" width="42" height="9" rx="4.5" style="fill:var(--c-hi)" opacity=".55"/>
  <rect x="242" y="92" width="54" height="24" rx="12" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".8"/>
  <rect x="248" y="95" width="42" height="9" rx="4.5" style="fill:var(--c-hi)" opacity=".55"/>
  <circle cx="70" cy="132" r="6.5" fill="#0b0c10" style="stroke:var(--btn-line)"/><circle class="led" cx="70" cy="132" r="3.4"/>
  <g class="btns"><circle cx="270" cy="132" r="6"/></g>
  <!-- painel central escuro com os quatro losangos coloridos -->
  <rect x="146" y="150" width="48" height="52" rx="6" fill="#090a0e" style="stroke:var(--c-stroke)" stroke-opacity=".7"/>
  <g>
    <rect x="156" y="161" width="13" height="13" rx="3" fill="#e53935" transform="rotate(45 162.5 167.5)"/>
    <rect x="171" y="161" width="13" height="13" rx="3" fill="#43a047" transform="rotate(45 177.5 167.5)"/>
    <rect x="156" y="178" width="13" height="13" rx="3" fill="#1e88e5" transform="rotate(45 162.5 184.5)"/>
    <rect x="171" y="178" width="13" height="13" rx="3" fill="#fdd835" transform="rotate(45 177.5 184.5)"/>
  </g>
  <!-- quatro portas de controle -->
  <g>
    <g id="n64port">
      <circle cx="68" cy="190" r="25" fill="url(#n64p)" style="stroke:var(--c-stroke)" stroke-opacity=".8"/>
      <rect x="48" y="174" width="40" height="32" rx="11" fill="#12131a"/>
      <rect x="55" y="181" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="189" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="197" width="26" height="4" rx="2" fill="#000"/>
    </g>
    <g transform="translate(54,0)">
      <circle cx="68" cy="190" r="25" fill="url(#n64p)" style="stroke:var(--c-stroke)" stroke-opacity=".8"/>
      <rect x="48" y="174" width="40" height="32" rx="11" fill="#12131a"/>
      <rect x="55" y="181" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="189" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="197" width="26" height="4" rx="2" fill="#000"/>
    </g>
    <g transform="translate(150,0)">
      <circle cx="68" cy="190" r="25" fill="url(#n64p)" style="stroke:var(--c-stroke)" stroke-opacity=".8"/>
      <rect x="48" y="174" width="40" height="32" rx="11" fill="#12131a"/>
      <rect x="55" y="181" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="189" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="197" width="26" height="4" rx="2" fill="#000"/>
    </g>
    <g transform="translate(204,0)">
      <circle cx="68" cy="190" r="25" fill="url(#n64p)" style="stroke:var(--c-stroke)" stroke-opacity=".8"/>
      <rect x="48" y="174" width="40" height="32" rx="11" fill="#12131a"/>
      <rect x="55" y="181" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="189" width="26" height="4" rx="2" fill="#000"/><rect x="55" y="197" width="26" height="4" rx="2" fill="#000"/>
    </g>
  </g>
  <g class="stickers"></g>
</svg>`
};

/* --------------------------- Super Nintendo (SNES) --------------------------- */
window.ART['snes'] = {
  vb: [380, 230],
  slot: { x: 0.5, y: 90 / 230 },
  slotW: 132,
  defaultShell: '#c6c4be',
  defaultBtn: '#6a5ea8',
  defaultHinge: '#9a6bff',
  rear: `
<svg class="rear" viewBox="0 0 380 230" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="snT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
  </defs>
  <path d="M44 34 H336 L366 94 H14Z" fill="url(#snT)" style="stroke:var(--c-stroke)" stroke-width="1.2" stroke-linejoin="round"/>
  <!-- cantos elevados do topo -->
  <path d="M44 34 H92 L82 94 H14Z" style="fill:var(--c-lo)" opacity=".35"/>
  <path d="M336 34 H288 L298 94 H366Z" style="fill:var(--c-lo)" opacity=".35"/>
  <path d="M100 46 H280 L290 90 H90Z" fill="#0f1015"/>
  <path d="M112 52 H268 L274 84 H106Z" fill="#1b1c23"/>
</svg>`,
  base: `
<svg class="base" viewBox="0 0 380 230" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="snF" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-mid)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
  </defs>
  <path d="M14 92 H366 V204 Q366 218 352 218 H28 Q14 218 14 204Z" fill="url(#snF)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <!-- power (esquerda), eject (meio) e reset (direita) -->
  <rect x="32" y="98" width="82" height="24" rx="4" style="fill:var(--btn);stroke:var(--btn-line)"/>
  <g style="stroke:var(--btn-line)" stroke-width="1.5" opacity=".7"><line x1="40" y1="106" x2="106" y2="106"/><line x1="40" y1="112" x2="106" y2="112"/></g>
  <text x="73" y="119" font-size="6.5" font-weight="700" text-anchor="middle" fill="#fff" opacity=".85" font-family="Inter,Arial,sans-serif" letter-spacing="1">POWER</text>
  <rect x="266" y="98" width="82" height="24" rx="4" style="fill:var(--btn);stroke:var(--btn-line)"/>
  <g style="stroke:var(--btn-line)" stroke-width="1.5" opacity=".7"><line x1="274" y1="106" x2="340" y2="106"/><line x1="274" y1="112" x2="340" y2="112"/></g>
  <text x="307" y="119" font-size="6.5" font-weight="700" text-anchor="middle" fill="#fff" opacity=".85" font-family="Inter,Arial,sans-serif" letter-spacing="1">RESET</text>
  <rect x="160" y="96" width="60" height="30" rx="3" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".7"/>
  <g style="stroke:var(--c-stroke)" stroke-width="1.5" opacity=".55"><line x1="168" y1="104" x2="212" y2="104"/><line x1="168" y1="110" x2="212" y2="110"/><line x1="168" y1="116" x2="212" y2="116"/></g>
  <rect class="hinge-led" x="34" y="132" width="312" height="3" rx="1.5"/>
  <circle class="led" cx="130" cy="110" r="3.6"/>
  <!-- fachada com 2 portas de controle e frisos no centro -->
  <path d="M26 140 H354 V200 H26Z" style="fill:var(--c-lo)" opacity=".28"/>
  <g>
    <rect x="34" y="150" width="112" height="42" rx="6" style="fill:var(--c-mid);stroke:var(--c-stroke)" stroke-opacity=".6"/>
    <rect x="44" y="158" width="92" height="26" rx="4" fill="#15161b"/>
    <g fill="#c9a24a"><rect x="58" y="166" width="4" height="10" rx="1"/><rect x="70" y="166" width="4" height="10" rx="1"/><rect x="82" y="166" width="4" height="10" rx="1"/><rect x="94" y="166" width="4" height="10" rx="1"/><rect x="106" y="166" width="4" height="10" rx="1"/><rect x="118" y="166" width="4" height="10" rx="1"/></g>
  </g>
  <g>
    <rect x="234" y="150" width="112" height="42" rx="6" style="fill:var(--c-mid);stroke:var(--c-stroke)" stroke-opacity=".6"/>
    <rect x="244" y="158" width="92" height="26" rx="4" fill="#15161b"/>
    <g fill="#c9a24a"><rect x="258" y="166" width="4" height="10" rx="1"/><rect x="270" y="166" width="4" height="10" rx="1"/><rect x="282" y="166" width="4" height="10" rx="1"/><rect x="294" y="166" width="4" height="10" rx="1"/><rect x="306" y="166" width="4" height="10" rx="1"/><rect x="318" y="166" width="4" height="10" rx="1"/></g>
  </g>
  <g style="stroke:var(--c-stroke)" stroke-width="2.5" opacity=".45"><line x1="172" y1="148" x2="172" y2="196"/><line x1="184" y1="148" x2="184" y2="196"/><line x1="196" y1="148" x2="196" y2="196"/><line x1="208" y1="148" x2="208" y2="196"/></g>
  <g class="btns"><rect x="0" y="0" width="0" height="0"/></g>
  <g class="stickers"></g>
</svg>`
};

window.ART['snesmini'] = {
  vb: [300, 210],
  slot: { x: 0.5, y: 0.24 },
  slotW: 90,
  defaultShell: '#c2c0ba',
  defaultBtn: '#6a5ea8',
  defaultHinge: '#9a6bff',
  base: `
<svg class="base" viewBox="0 0 300 210" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="smS" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
  </defs>
  <rect x="34" y="30" width="232" height="164" rx="30" fill="url(#smS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <path d="M60 62 H240" style="stroke:var(--c-stroke)" stroke-width="2" opacity=".7"/>
  <rect class="hinge-led" x="56" y="70" width="188" height="3" rx="1.5"/>
  <rect x="96" y="40" width="108" height="10" rx="5" style="fill:var(--c-lo)" opacity=".9"/>
  <g class="btns"><circle cx="102" cy="104" r="11"/><circle cx="150" cy="104" r="11"/><circle cx="198" cy="104" r="11"/></g>
  <circle class="led" cx="62" cy="104" r="4"/>
  <g fill="#17181d" style="stroke:var(--c-stroke)" stroke-opacity=".6"><rect x="70" y="146" width="66" height="30" rx="9"/><rect x="164" y="146" width="66" height="30" rx="9"/></g>
  <g fill="#000"><rect x="78" y="154" width="50" height="12" rx="4"/><rect x="172" y="154" width="50" height="12" rx="4"/></g>
  <g class="stickers"></g>
</svg>`
};

/* ------------------------- Console genérico ---------------------------- */
window.ART['generic'] = {
  vb: [300, 300],
  slot: { x: 0.5, y: 6 / 300 },
  slotW: 100,
  screen: { x: 50, y: 40, w: 200, h: 130 },
  defaultShell: '#31343d',
  defaultHinge: '#38b6ff',
  base: `
<svg class="base" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="ngeS" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <clipPath id="ngeC"><rect x="50" y="40" width="200" height="130" rx="4"/></clipPath>
  </defs>
  <rect x="20" y="6" width="260" height="288" rx="26" fill="url(#ngeS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <rect x="110" y="6" width="80" height="5" rx="2.5" fill="#050608"/>
  <rect x="42" y="32" width="216" height="146" rx="8" fill="#07080b"/>
  <rect class="screen" x="50" y="40" width="200" height="130" rx="4"/>
  <image class="scr-img" x="50" y="40" width="200" height="130" preserveAspectRatio="xMidYMid slice" clip-path="url(#ngeC)"/>
  <circle cx="90" cy="236" r="22" fill="#0e0f13" style="stroke:var(--btn-line)"/>
  <g class="btns"><circle cx="210" cy="224" r="9"/><circle cx="236" cy="246" r="9"/></g>
  <circle class="led" cx="40" cy="190" r="3"/>
  <rect class="hinge-led" x="60" y="186" width="180" height="3" rx="1.5"/>
  <g class="stickers"></g>
</svg>`
};

/* ---------------------------- Adesivos prontos ---------------------------- */
/* Formas vetoriais centradas em (0,0), de -16 a +16. Sem personagens de ninguém.
 * Pra usar imagens suas, jogue PNG/SVG na pasta "stickers" (ao lado do games.json). */
window.STICKERS = {
  estrela:   { name: 'Estrela',   d: 'M0-15 4.4-5 15-4.2 7 3.2 9.3 14 0 8.4-9.3 14-7 3.2-15-4.2-4.4-5Z' },
  raio:      { name: 'Raio',      d: 'M4-16-9 2h8L-3 16 11-5H3Z' },
  coracao:   { name: 'Coração',   d: 'M0 13C-18 0-14-14-6-14-2-14 0-11 0-9 0-11 2-14 6-14 14-14 18 0 0 13Z' },
  lua:       { name: 'Lua',       d: 'M6-14A15 15 0 1 0 14 7 12 12 0 0 1 6-14Z' },
  chama:     { name: 'Chama',     d: 'M0-16C3-8 12-5 12 4A12 12 0 0 1-12 4C-12-2-8-4-6-9-3-6-2-4 0-3 2-8 0-12 0-16Z' },
  brilho:    { name: 'Brilho',    d: 'M0-16 3-3 16 0 3 3 0 16-3 3-16 0-3-3Z' },
  triangulo: { name: 'Triângulo', d: 'M0-14 15 12H-15Z' },
  rombo:     { name: 'Losango',   d: 'M0-16 12 0 0 16-12 0Z' },
  alvo:      { name: 'Alvo',      d: 'M0-15A15 15 0 1 0 .01-15ZM0-9A9 9 0 1 1-.01-9ZM0-4A4 4 0 1 0 .01-4Z', rule: 'evenodd' }
};


/* ------------------------- Game Boy Advance (GBA) ------------------------- */
window.ART['gba'] = {
  vb: [340, 230],
  slot: { x: 0.5, y: 5 / 230 },
  slotW: 92,
  screen: { x: 109, y: 62, w: 122, h: 82 },
  defaultShell: '#5b4fc4',
  defaultBtn: '#d9d9e2',
  defaultHinge: '#b9a8ff',
  base: `
<svg class="base" viewBox="0 0 340 230" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="gbS" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <linearGradient id="gbG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="gbC"><rect x="109" y="62" width="122" height="82" rx="2"/></clipPath>
  </defs>
  <!-- corpo: pontas arredondadas como o GBA original -->
  <path d="M34 14 H306 Q330 14 330 40 V150 Q330 216 266 218 H74 Q10 216 10 150 V40 Q10 14 34 14Z" fill="url(#gbS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <path d="M20 160 Q22 206 74 208 H266 Q318 206 320 160" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="5" stroke-linecap="round"/>
  <!-- ranhura do cartucho -->
  <rect x="106" y="3" width="128" height="14" rx="3" fill="#0b0c10"/>
  <rect class="hinge-led" x="116" y="20" width="108" height="3" rx="1.5"/>
  <!-- moldura da tela + texto -->
  <rect x="84" y="32" width="172" height="136" rx="9" fill="#2a2c36" style="stroke:var(--c-stroke)" stroke-opacity=".6"/>
  <rect x="92" y="40" width="156" height="104" rx="3" fill="#0b0c10"/>
  <rect class="screen" x="109" y="62" width="122" height="82" rx="2"/>
  <image class="scr-img" x="109" y="62" width="122" height="82" preserveAspectRatio="xMidYMid slice" clip-path="url(#gbC)"/>
  <rect x="109" y="62" width="122" height="82" rx="2" fill="url(#gbG)"/>
  <text x="170" y="157" font-size="7.5" font-weight="800" text-anchor="middle" fill="#9ea2b0" font-family="Inter,Arial,sans-serif" letter-spacing="1.4">GAME BOY ADVANCE</text>
  <circle class="led" cx="98" cy="68" r="2.8"/>
  <text x="98" y="82" font-size="4.5" text-anchor="middle" fill="#9ea2b0" font-family="Inter,Arial,sans-serif">BATTERY</text>
  <!-- direcional branco com relevo -->
  <g transform="translate(46,104)">
    <path d="M-7 -23 h14 v16 h16 v14 h-16 v16 h-14 v-16 h-16 v-14 h16z" fill="#f1f1f6" stroke="#9a9aa8" stroke-width="1.2"/>
    <circle r="5" fill="#d3d3dc"/>
  </g>
  <!-- A e B -->
  <g>
    <circle cx="276" cy="118" r="13" style="fill:var(--btn);stroke:var(--btn-line)"/><circle cx="302" cy="98" r="13" style="fill:var(--btn);stroke:var(--btn-line)"/>
    <text x="276" y="122" font-size="9" font-weight="800" text-anchor="middle" fill="#6b6b78" font-family="Inter,Arial,sans-serif">B</text>
    <text x="302" y="102" font-size="9" font-weight="800" text-anchor="middle" fill="#6b6b78" font-family="Inter,Arial,sans-serif">A</text>
  </g>
  <!-- select / start -->
  <g><circle cx="46" cy="168" r="6" style="fill:var(--btn);stroke:var(--btn-line)"/><circle cx="60" cy="184" r="6" style="fill:var(--btn);stroke:var(--btn-line)"/></g>
  <!-- alto-falante em diagonal -->
  <g stroke="#0b0c10" stroke-width="3" stroke-linecap="round" opacity=".5">
    <line x1="270" y1="160" x2="296" y2="150"/><line x1="272" y1="170" x2="298" y2="160"/><line x1="274" y1="180" x2="300" y2="170"/><line x1="276" y1="190" x2="302" y2="180"/>
  </g>
  <g class="stickers"></g>
</svg>`
};

/* ------------------------- Game Boy Advance SP (opção) ------------------------- */
window.ART['gbasp'] = {
  vb: [340, 300],
  slot: { x: 0.5, y: 5 / 300 },
  slotW: 92,
  screen: { x: 102, y: 42, w: 136, h: 91 },
  defaultShell: '#b9bcc4',
  defaultBtn: '#6b6e78',
  defaultHinge: '#9fb6ff',
  base: `
<svg class="base" viewBox="0 0 340 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="spS" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <linearGradient id="spH" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset=".5" style="stop-color:var(--c-lo)"/><stop offset="1" style="stop-color:var(--c-hi)"/>
    </linearGradient>
    <linearGradient id="spG" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="spC"><rect x="102" y="42" width="136" height="91" rx="2"/></clipPath>
  </defs>
  <!-- tampa com a tela -->
  <rect x="40" y="6" width="260" height="150" rx="18" fill="url(#spS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <rect x="106" y="1" width="128" height="9" rx="3" fill="#0b0c10"/>
  <rect class="hinge-led" x="124" y="12" width="92" height="3" rx="1.5"/>
  <rect x="58" y="22" width="224" height="122" rx="9" fill="#1d1f27"/>
  <rect x="66" y="28" width="208" height="110" rx="4" fill="#0b0c10"/>
  <rect class="screen" x="102" y="42" width="136" height="91" rx="2"/>
  <image class="scr-img" x="102" y="42" width="136" height="91" preserveAspectRatio="xMidYMid slice" clip-path="url(#spC)"/>
  <rect x="102" y="42" width="136" height="91" rx="2" fill="url(#spG)"/>
  <g style="fill:var(--c-hi);stroke:var(--c-stroke)" stroke-opacity=".6"><circle cx="50" cy="18" r="4"/><circle cx="290" cy="18" r="4"/><circle cx="50" cy="146" r="4"/><circle cx="290" cy="146" r="4"/><circle cx="170" cy="150" r="3.5"/></g>
  <!-- dobradiça -->
  <rect x="58" y="154" width="224" height="22" rx="11" fill="url(#spH)" style="stroke:var(--c-stroke)" stroke-opacity=".7"/>
  <rect x="150" y="154" width="40" height="22" rx="4" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".6"/>
  <g style="stroke:var(--c-stroke)" stroke-width="1.5" opacity=".5"><line x1="74" y1="158" x2="74" y2="172"/><line x1="266" y1="158" x2="266" y2="172"/></g>
  <circle class="led" cx="296" cy="188" r="3"/>
  <!-- parte de baixo -->
  <rect x="22" y="170" width="296" height="124" rx="26" fill="url(#spS)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <ellipse cx="92" cy="232" rx="46" ry="38" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".6" opacity=".6"/>
  <g transform="translate(92,232)"><path d="M-6 -22 h12 v16 h16 v12 h-16 v16 h-12 v-16 h-16 v-12 h16z" style="fill:var(--btn);stroke:var(--btn-line)"/></g>
  <g transform="rotate(-18 250 220)">
    <rect x="206" y="198" width="90" height="44" rx="22" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".6" opacity=".6"/>
    <circle cx="234" cy="220" r="13" style="fill:var(--btn);stroke:var(--btn-line)"/><circle cx="268" cy="220" r="13" style="fill:var(--btn);stroke:var(--btn-line)"/>
  </g>
  <g fill="#0b0c10" opacity=".55"><circle cx="156" cy="226" r="2.2"/><circle cx="166" cy="226" r="2.2"/><circle cx="176" cy="226" r="2.2"/><circle cx="151" cy="236" r="2.2"/><circle cx="161" cy="236" r="2.2"/><circle cx="171" cy="236" r="2.2"/><circle cx="181" cy="236" r="2.2"/><circle cx="156" cy="246" r="2.2"/><circle cx="166" cy="246" r="2.2"/><circle cx="176" cy="246" r="2.2"/></g>
  <g><rect x="132" y="268" width="34" height="9" rx="4.5" style="fill:var(--btn);stroke:var(--btn-line)" transform="rotate(-12 149 272)"/><rect x="176" y="268" width="34" height="9" rx="4.5" style="fill:var(--btn);stroke:var(--btn-line)" transform="rotate(-12 193 272)"/></g>
  <g class="stickers"></g>
</svg>`
};

/* ------------------------------ PlayStation (PS1) ------------------------------ */
window.ART['ps1'] = {
  vb: [440, 300],
  slot: { x: 0.5, y: 0.3 },
  slotW: 120,
  well: { cx: 220, cy: 130, rx: 112, ry: 28 },
  defaultShell: '#a2a4aa',
  defaultBtn: '#45464d',
  defaultHinge: '#7ea3ff',
  base: `
<svg class="base" viewBox="0 0 440 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="psT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
    <linearGradient id="psF" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-mid)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
    <radialGradient id="psW" cx=".5" cy=".4" r=".7">
      <stop offset="0" style="stop-color:var(--c-blk)"/><stop offset="1" style="stop-color:var(--c-dk)"/>
    </radialGradient>
  </defs>
  <!-- tampo -->
  <path d="M78 72 H362 Q374 72 380 84 L416 166 H24 L60 84 Q66 72 78 72Z" fill="url(#psT)" style="stroke:var(--c-stroke)" stroke-opacity=".6"/>
  <!-- botões de cima -->
  <rect x="62" y="82" width="32" height="12" rx="4" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".6"/>
  <ellipse cx="220" cy="130" rx="112" ry="28" fill="url(#psW)" style="stroke:var(--c-dk)" stroke-width="2"/>
  <ellipse class="hinge-led gc" cx="220" cy="130" rx="118" ry="31" stroke-width="3"/>
  <!-- frente -->
  <rect x="24" y="162" width="392" height="124" rx="12" fill="url(#psF)" style="stroke:var(--c-stroke)" stroke-opacity=".5"/>
  <circle cx="62" cy="190" r="8" style="fill:var(--c-dk);stroke:var(--c-stroke)"/><circle class="led" cx="62" cy="190" r="3.4"/>
  <g class="btns"><rect x="296" y="182" width="30" height="14" rx="4"/><rect x="334" y="182" width="30" height="14" rx="4"/><rect x="372" y="182" width="26" height="14" rx="4"/></g>
  <!-- portas: 2 de controle e 2 de memory card -->
  <g style="fill:var(--c-blk);stroke:var(--c-stroke)" stroke-opacity=".7">
    <rect x="52" y="226" width="86" height="40" rx="7"/><rect x="152" y="226" width="86" height="40" rx="7"/>
    <rect x="262" y="226" width="62" height="40" rx="7"/><rect x="338" y="226" width="62" height="40" rx="7"/>
  </g>
  <g style="fill:var(--c-vdk)">
    <rect x="62" y="236" width="66" height="14" rx="3"/><rect x="162" y="236" width="66" height="14" rx="3"/>
    <rect x="272" y="238" width="42" height="10" rx="3"/><rect x="348" y="238" width="42" height="10" rx="3"/>
  </g>
  <g class="stickers"></g>
</svg>`,
  lid: `
<svg class="lid" viewBox="0 0 440 300" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="psL" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
  </defs>
  <g class="lidshape">
    <ellipse cx="220" cy="130" rx="122" ry="33" fill="url(#psL)" style="stroke:var(--c-stroke)" stroke-opacity=".7"/>
    <ellipse cx="220" cy="130" rx="92" ry="22" fill="none" stroke="#fff" stroke-opacity=".22"/>
    <ellipse cx="220" cy="130" rx="18" ry="5" fill="#fff" fill-opacity=".3"/>
  </g>
</svg>`
};

/* ------------------------------ Wii U (Cemu) ------------------------------ */
/* Disco de 12 cm (Wii U Optical Disc, 25 GB, baseado em Blu-ray, bordas arredondadas): entra pela
 * fenda do console (slot-loading), então aqui o disco desce por trás da frente, como um cartucho. */
window.ART['wiiu'] = {
  vb: [440, 230],
  slot: { x: 0.5, y: 74 / 230 },
  slotW: 150,
  discSlot: true,
  well: { cx: 220, cy: 74, rx: 75, ry: 8 },   // marca "este console usa disco"
  defaultShell: '#e9ecf1',
  defaultBtn: '#3a8dde',
  defaultHinge: '#2fb8ff',
  rear: `
<svg class="rear" viewBox="0 0 440 230" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="wuT" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
  </defs>
  <path d="M46 30 H394 Q408 30 414 44 L428 76 H12 L26 44 Q32 30 46 30Z" fill="url(#wuT)" style="stroke:var(--c-stroke)" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M60 52 H380 L388 72 H52Z" fill="#0c0d11"/>
  <path d="M70 58 H370 L374 70 H66Z" fill="#1a1c24"/>
</svg>`,
  base: `
<svg class="base" viewBox="0 0 440 230" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="wuG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-hi)"/><stop offset="1" style="stop-color:var(--c-mid)"/>
    </linearGradient>
    <linearGradient id="wuM" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" style="stop-color:var(--c-mid)"/><stop offset="1" style="stop-color:var(--c-lo)"/>
    </linearGradient>
  </defs>
  <!-- corpo: parte de cima brilhante, parte de baixo fosca -->
  <path d="M12 72 H428 V190 Q428 210 408 210 H32 Q12 210 12 190Z" fill="url(#wuM)" style="stroke:var(--c-stroke)" stroke-width="1.2"/>
  <path d="M12 72 H428 V122 H12Z" fill="url(#wuG)" opacity=".95"/>
  <path d="M26 80 H300" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>
  <line x1="12" y1="122" x2="428" y2="122" style="stroke:var(--c-stroke)" stroke-opacity=".45"/>
  <!-- barra de luz da fenda (azul quando tem disco) -->
  <rect class="hinge-led" x="388" y="82" width="5" height="34" rx="2.5"/>
  <!-- botão power e LED -->
  <circle cx="54" cy="98" r="10" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".7"/>
  <circle class="led" cx="54" cy="98" r="3.6"/>
  <!-- botões sync / eject -->
  <g class="btns"><circle cx="326" cy="98" r="7"/><circle cx="352" cy="98" r="7"/></g>
  <!-- logo -->
  <text x="220" y="104" font-size="15" font-weight="800" text-anchor="middle" fill="#2c88d8" opacity=".9" font-family="Inter,Arial,sans-serif" letter-spacing="1">Wii U</text>
  <!-- grade de ventilação e abas de USB / SD -->
  <g style="stroke:var(--c-stroke)" stroke-width="2.2" stroke-linecap="round" opacity=".38">
    <line x1="150" y1="150" x2="290" y2="150"/><line x1="150" y1="162" x2="290" y2="162"/><line x1="150" y1="174" x2="290" y2="174"/><line x1="150" y1="186" x2="290" y2="186"/>
  </g>
  <rect x="34" y="146" width="84" height="40" rx="8" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".5"/>
  <rect x="46" y="158" width="26" height="14" rx="3" fill="#111218"/><rect x="82" y="158" width="26" height="14" rx="3" fill="#111218"/>
  <rect x="338" y="148" width="68" height="36" rx="8" style="fill:var(--c-lo);stroke:var(--c-stroke)" stroke-opacity=".5"/>
  <rect x="352" y="160" width="40" height="8" rx="2" fill="#111218"/>
  <g class="stickers"></g>
</svg>`
};
