# CAR-029 — controles móveis (etapa parcial)

Joystick radial analógico com zona morta, controle de sprint por toggle e ações Latir, Faro, Interagir, Pular. Entrada de toque não injeta eventos de teclado: combina com WASD no mesmo InputFrame; ações são drenadas uma vez. Captura de pointer ID separa joystick de gesto de câmera. Chaves e touch limpam no blur/pausa; controles somem em cinemáticas e diálogos. HUD adaptado para pointer coarse, incluindo dicas sem nomes de teclas.

## Validação
- 32 testes Vitest, incluindo dois novos de joystick e combinação de fontes, typecheck/lint/build (avisos preexistentes).
- Chromium 158.0.8127.0, headless SwiftShader, **emulação** 390×844 com toque real via CDP: iniciou pelo menu, selecionou corrida pelo botão, moveu joystick até avançar para missão 2, tocou Latir/Faro, confirmou Faro ativo, pausou (controles ocultos), retomou (sprint zerado), sem erros de console/página.
- [Captura do fluxo](mobile-touch.png). Reprodução com o build servido em QA_URL e Playwright/Chromium fornecidos:
```sh
PLAYWRIGHT_MODULE=/caminho/playwright/index.mjs CHROMIUM_PATH=/caminho/chromium QA_URL=http://localhost:4173 node tests/e2e/mobile-touch.mjs
```
- Nenhum aparelho físico, gamepad ou Safari foi testado. CAR-029 não está finalizado.
