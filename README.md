# Estação da Emulação 🎮

Frontend de emuladores para **Windows**: uma estante 3D de cartuchos e discos, o console desenhado embaixo e, ao dar *Jogar*, a mídia gira, encaixa no console e o emulador abre o jogo.

Consoles: **GameCube, 3DS, DS, Wii U, N64, SNES, GBA e PS1** (os emuladores são independentes; você baixa do site oficial de cada um).

> O projeto **não inclui** ROMs, BIOS, chaves nem emuladores. Use apenas jogos que você tem o direito de usar.

## Como usar (usuário final)

1. Vá em **Releases**, baixe o `.zip`, extraia a pasta **inteira** e abra o `EstacaoDaEmulacao.exe` (não precisa instalar nada).
2. Na primeira execução abre o **assistente de configuração**:
   - **Onde ficam seus jogos?** No PC, ou em pendrive/HD externo (o app acha a unidade pelo *nome*, mesmo se a letra mudar).
   - **Pasta dos emuladores**: o app procura os `.exe` lá dentro (dá pra escolher o `.exe` de cada emulador à mão).
   - **Pasta das ROMs**: uma pasta principal com uma subpasta por console (`GBA`, `N64`, `SNES`, `NDS`, `3DS`, `WiiU`, `PS1`, `GameCube`…) ou uma pasta para cada console.
   - Dá pra **pular** e mudar depois em ⚙ → Geral → *Assistente de configuração*.
3. Pronto: os jogos aparecem sozinhos (reconhecimento automático) e as capas são baixadas do catálogo [libretro-thumbnails](https://github.com/libretro-thumbnails).

As suas escolhas ficam em `save.json`, ao lado do `.exe` (ou em `config/` no modo desenvolvimento). O `games.json` ao lado dele guarda consoles, emuladores e (opcional) jogos personalizados.

Se um jogo não abrir, veja o `launch-log.txt` (mesma pasta do `save.json`).

## Rodar em modo desenvolvimento

Requisitos: [Node.js](https://nodejs.org) 18+ (recomendado 20 LTS).

```powershell
git clone https://github.com/arthurmaliskistempniak-creator/estacao-da-emulacao.git
cd estacao-da-emulacao
npm install        # usa o package-lock.json (Electron 33.4.11 fixo)
npm start          # abre o app (ou: npm run dev)
```

Para refazer o assistente do zero, apague `config/save.json`.

## Gerar o `.exe` portátil

```powershell
npm run build:dir
```

O app sai em `dist/win-unpacked/EstacaoDaEmulacao.exe` (para compartilhar, compacte a pasta `win-unpacked` inteira). Existe também `npm run build`, que tenta gerar um `.exe` portátil de arquivo único (experimental, baixa componentes extras). Se o build travar em *"output file is locked for writing"*, é o antivírus: adicione uma exclusão para a pasta do projeto ou pause a proteção em tempo real durante o build.

## Personalizar (`games.json`)

```json
{
  "settings": { "fullscreen": false, "autoScan": true },
  "consoles": { "gba": { "name": "Game Boy Advance", "short": "GBA", "art": "gba", "media": "cart", "emulator": "mgba", "coverSystem": "Nintendo - Game Boy Advance" } },
  "emulators": { "mgba": { "name": "mGBA", "exeName": ["mGBA.exe"], "args": ["{rom}"], "fullscreenArgs": ["-f"] } },
  "games": [ { "id": "meu-jogo", "console": "gba", "title": "Meu Jogo", "rom": "Meu Jogo.gba", "coverName": "Nome no libretro-thumbnails" } ]
}
```

- **Capa que não achou?** Ponha `covers/<id>.png`, ou use `coverUrl`/`coverName` no jogo, ou `"coverOverrides": [{ "match": "nome", "coverUrl": "https://..." }]` na raiz.
- **Arte do disco/cartucho** (diferente da capa da caixa): `covers/<id>-art.png` (ou `artUrl`).
- **Ordem dos consoles**: `settings.consoleOrder` (padrão: GameCube, 3DS, DS, Wii U, N64, SNES, GBA, PS1).
- Wii U: formatos `.wua`, `.wud`, `.wux`, `.rpx` pelo [Cemu](https://cemu.info). Discos criptografados precisam do `keys.txt` configurado no Cemu.

## Estrutura

| Arquivo | Função |
|---|---|
| `main.js` | processo principal (Electron): unidades, assistente, emuladores, capas, `save.json` |
| `preload.js` | ponte segura (`contextBridge`) entre o app e o sistema |
| `scan.js` | reconhecimento automático de ROMs |
| `covers.js` | busca de capas no libretro-thumbnails |
| `renderer/` | interface (estante 3D, consoles em SVG, configurações, assistente) |
| `config/games.json` | consoles, emuladores e jogos personalizados |

## Licença

[MIT](LICENSE)
