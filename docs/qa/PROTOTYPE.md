# QA — protótipo integrado (30/12/2026)

## Resultado funcional
**PASS** para o recorte, não aprovação do quality gate completo.

Teste dirigido pelo teclado real e controles do menu, sem teleporte ou alteração direta do save. Chromium headless 158.0.8127.0, 960×540, SwiftShader, escala 1, qualidade baixa. A navegação chegou ao estado complete, com seis missões salvas: ch01.wake, ch01.chase, ch01.bread, ch01.territory, ch01.scent e ch02.meet. Pausa congelou o estado; save foi retomado após recarregar; zero erros de console/página no teste. O arquivo [run.json](evidence/run.json) preserva as medições e checkpoints.

- [Menu](evidence/01-menu.png)
- [Roubo de pão](evidence/04-bread.png)
- [Cinemática](evidence/07-cinematic.png)
- [Conclusão](evidence/08-complete.png)

## Verificações locais da integração
- lint: passou com 2 avisos.
- typecheck: passou.
- testes unitários: 26 passaram.
- testes do pipeline de assets: 6 passaram.
- build: passou; JS inicial de aproximadamente 2,49 MB bruto / 660 KB gzip, com aviso de chunk grande.

## Performance — NÃO APROVADA
Amostra curta de 11 frames em renderização **por software**: 4,18 FPS, p50 de 250 ms e p95 de 316,5 ms; transferência HTTP de 659.053 bytes. Esta medida não representa uma GPU real. O benchmark sintético inicial não é comparável à vila completa.

Priorizar perfil CPU/GPU, instancing/batching, redução de sombras e custo dos materiais, LOD, resolução adaptativa e teste em desktop/mobile reais. Continuam pendentes testes longos, Safari, dispositivos físicos, touchscreen e assets finais. Nenhuma publicação em produção.

## Reprodução
```bash
pnpm install --frozen-lockfile
pnpm build
# Com Playwright e Chromium disponíveis:
PLAYWRIGHT_MODULE=/caminho/playwright/index.mjs CHROMIUM_PATH=/caminho/chromium node tests/e2e/vertical-slice.mjs
```
O script pode usar uma URL de build já servida via variável QA_URL. QA_OUTPUT permite gravar as evidências em outro diretório. O Playwright não foi adicionado ao lockfile nesta etapa; forneça o módulo separadamente. O script força SwiftShader para reprodução headless. Não é teste de hardware.
