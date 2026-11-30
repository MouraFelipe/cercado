# Cercado

Versão digital, pessoal e gratuita, de um jogo de tabuleiro de cercar território (inspirado no **Wall Go**, de *The Devil's Plan*). Nome e visual próprios, com tema de madeira.

👉 **Jogar:** https://mourafelipe.github.io/cercado/

<img src="qrcode.png" width="200" alt="QR code do Cercado">

O mesmo jogo também roda publicado no Claude: https://claude.ai/artifact/NXcw7UTXHHvsGPg2AjVzHh

## Modos
- **Online com um amigo:** sala por código ou link, cada um no seu celular.
- **Contra o computador:** Fácil ou Normal. No Normal, ele olha 3 jogadas à frente (a dele, a resposta do adversário e a dele de novo), para fugir quando vai ser cercado em vez de se trancar.
- **2 jogadores neste aparelho:** passam o celular a cada jogada.

## Regras: Clássico ou Simples
Escolha no menu inicial (vale para todos os modos; no online, quem cria a sala define):
- **Clássico** (padrão): as regras abaixo.
- **Simples:** a peça anda **só 1 casa** por vez e **não tem derrubador**. O resto é igual.

1. **Começo:** cada jogador já tem 2 peças no tabuleiro e coloca mais 2 onde quiser (ordem: 1 · 2 · 2 · 1).
2. **Na sua vez:** escolha uma peça sua e ande até 2 casas na horizontal ou vertical (pode fazer curva ou ficar parado), sem atravessar muros nem peças.
3. **Depois de andar, levante um muro** em um dos lados livres da casa onde a peça parou. Muros não saem mais.
4. **Derrubador:** uma vez por partida, antes de andar, você pode derrubar um muro que encosta em uma peça sua.
5. **Fim:** quando nenhuma área tem peças dos dois jogadores juntas. Cada área fechada só com peças suas vale 1 ponto por casa; áreas sem peças não contam.
6. **Empate:** vence quem tiver a maior área única.
7. Jogador sem jogada possível passa a vez.

## App no celular
No site, o Cercado pode ser instalado na tela inicial e abre como app (tela cheia, com ícone próprio). Contra o computador e a dois no mesmo aparelho funcionam até sem internet; o online precisa de internet.
- **Android:** no Chrome, menu ⋮ → **Instalar app** (ou o botão **Baixar o app** no menu do jogo)
- **iPhone:** no Safari, **Compartilhar** → **Adicionar à Tela de Início**

## Arquivos
- `docs/` é o site publicado pelo GitHub Pages (não precisa de build):
  - `index.html`: interface, sons e modo online
  - `engine.js`: regras do jogo e computador (sem interface)
  - `firebase-app-compat.js` e `firebase-database-compat.js`: Firebase JS SDK 11.10.0 (só o Realtime Database), usado no online do site
  - `manifest.webmanifest`, `sw.js` e `icon-*.png`: app instalável e cópia para jogar sem internet
- O modo online escolhe a conexão pelo lugar onde o jogo abre:
  - **no site:** Firebase Realtime Database (projeto `cercado-online`, plano grátis Spark). Cada aparelho grava a sua presença em `salas/CÓDIGO/<rótulo>`; quando sai, o Firebase apaga sozinho (onDisconnect) e a sala vazia some do banco;
  - **no Claude:** recurso de salas do Claude, porque lá a página não pode abrir WebSocket nem WebRTC.
- Os dois lados publicam o estado completo da partida com um número de sequência; vale sempre o mais novo.

### Regras de segurança do Firebase
Publicadas no console (Realtime Database → Regras). Permitem só o formato do jogo: código de sala de 5 caracteres, rótulo `host` ou `g...`, campos `p` (texto até 6 mil caracteres) e `t` (horário). Ninguém consegue listar as salas.

```json
{
  "rules": {
    "salas": {
      "$code": {
        ".read": "$code.matches(/^[A-HJ-NP-Z2-9]{5}$/)",
        "$peer": {
          ".write": "$code.matches(/^[A-HJ-NP-Z2-9]{5}$/) && $peer.matches(/^(host|g[a-z0-9]{1,12})$/)",
          ".validate": "newData.hasChildren(['p', 't'])",
          "p": { ".validate": "newData.isString() && newData.val().length < 6000" },
          "t": { ".validate": "newData.isNumber() && newData.val() <= now + 60000" },
          "$other": { ".validate": false }
        }
      }
    }
  }
}
```
O plano grátis aceita até 100 conexões ao mesmo tempo (cerca de 50 partidas).

## Testes
`tests/test_online.py` simula dois celulares jogando uma partida inteira online (sincronização, sala cheia, reconexão pelo link, jogar de novo e sala inexistente), sem internet:

```
pip install playwright && playwright install chromium
python tests/test_online.py site     # conexão do site (Firebase simulado)
python tests/test_online.py claude   # conexão do Claude (sala simulada)
python tests/test_app_simples.py     # app instalável, sem internet e regras Simples (local e online)
```

A versão anterior (React + TypeScript, com modo de 3 jogadores) continua no histórico do git, no commit `a846b01`.
