# CAR-020 — perfil de renderização da vila

Status: **otimização parcial / gate de desempenho aberto**. Comparação local em 30/12/2026 sobre base `f55b656`, antes de integrar outros PRs de rig/NPC/campanha. Sem dependências novas de runtime; sem gastos; sem mudança de colliders, spawns ou marcadores.

## Alterações

- Materiais opacos da vila passam para um material lit compartilhado com cores por vértice em espaço linear (a mesma conversão de cor do `material.diffuse`). As faces e as normais originais continuam. Batches de 16 m por célula + tier de sombras; triângulos longos, como a estrada, vão a grupo global separado para não ampliar os bounds de células locais. Índices limitados a 65.535 vértices por batch.
- Placas texturizadas continuam independentes para preservar legibilidade. Assets dinâmicos e mapa de colisão não mudam. Mantém frustum culling do PlayCanvas.
- Perfis: **low** cap de DPR 0,75 mesmo em tela DPR 1 e desliga sombras projetadas; **medium** cap 1,4, sombra PCF1 de até 512 px e 28 m; **high** cap 2, preserva sombras definidas no cenário até 1024 px / 40 m. O HUD permanece em CSS, sem redução de resolução. Luzes que não projetavam sombra nunca são ativadas como casters. O perfil é atualizado na escolha de qualidade, resize e no primeiro frame após construção da cena. Novas luzes de futuras regiões precisam receber o perfil na sua inicialização.
- Testes unitários para as regras de batching, linearidade das cores passadas aos buffers, preservação de winding/normais, culling por setores, separação de sombra, limite de índice e política de perfis.

## Comparação controlada

Chromium headless 158.0.8127.0, **ANGLE WebGL 2 / Vulkan SwiftShader (CPU)**, viewport 960x540 DPR 1, build estático de produção. A instrumentação conta chamadas WebGL de desenho/triângulos (incluindo pass de sombra); executa 1,5 s de aquecimento e ~5 s de amostragem por perfil. Câmera inicial estacionária, interações reais do menu e pause; sem teleporte. Mesma instrumentação antes/depois, cada perfil inicia após seleção no menu. O ambiente não tem GPU física disponível e a carga do host pode variar; não extrapolar FPS para hardware de usuários. Métricas não são diretamente comparáveis ao playthrough anterior, que tinha amostra, sequência e posição diferentes.

| Métrica | Low antes | Low depois | Medium antes | Medium depois |
|---|---:|---:|---:|---:|
| FPS médio | 14,01 | 21,91 | 7,95 | 9,84 |
| Frame p50 (ms) | 100 | 50 | 116,7 | 100 |
| Frame p95 (ms) | 116,7 | 66,7 | 249,9 | 133,3 |
| Draw calls p50 | 301 | 138 | 301 | 298 |
| Triângulos p50 submetidos | 126.724 | 58.470 | 126.724 | 124.482 |
| Frames amostrados | 71 | 111 | 40 | 50 |
| Canvas interno | 960x540 | 720x405 | 960x540 | 960x540 |
| Erros no console | 0 | 0 | 0 | 0 |

No low, redução observada de **54,2% em draw calls** e **53,9% em triângulos submetidos**, com aproximadamente 56,3% mais FPS na amostra. A maior parcela da redução vem do desligamento da passagem de sombras; não atribuir toda a redução ao batching. Low atinge o objetivo de draw calls de 100–150 da SPEC neste enquadramento; não atingiu 30 FPS por software. No medium, o custo de sombras e dos atores dinâmicos ainda domina. A captura visual confirma o trade-off: cena intacta, low perde sombras e nitidez; medium mantém sombras e resolução.

- Dados brutos: [antes](render-evidence/before.json) · [depois](render-evidence/after.json).
- Capturas reais pós-otimização: [low](render-evidence/low.png) · [medium](render-evidence/medium.png).

## Reprodução

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm lint
pnpm build
# Servir apps/game/dist em http://127.0.0.1:4311.
# Com Playwright/Chromium instalados, em shell que compartilha rede local com servidor:
PLAYWRIGHT_MODULE=/caminho/playwright/index.mjs \
CHROMIUM_PATH=/caminho/chromium \
QA_URL=http://127.0.0.1:4311 \
QA_OUTPUT=/tmp/render-profile.json \
QA_SCREENSHOT_DIR=/tmp/render-profile \
node tests/perf/render-profile.mjs
```

A comparação força WebGL2 e SwiftShader; não é prova de fallback WebGPU em dispositivo físico. O script não adiciona dependência ao lockfile. Testes locais: typecheck passou; 31 testes unitários passaram (5 novos); lint sem erros (2 avisos pré-existentes); build estático passou, aviso de chunk grande permanece (JS ~660 KB gzip).

## Regressão funcional

O teste existente `tests/e2e/vertical-slice.mjs` também foi executado no build otimizado: **PASS**, seis missões concluídas sem erros de página/console; pause congelou a posição, save retomou após reload e a cinemática foi pulada pelos controles normais. [Registro bruto](render-evidence/e2e.json). A medição de FPS do E2E no corredor foi 11,43 FPS (30 frames, p95 149,9 ms), diferindo do perfil estacionário; reforça que não podemos considerar o gate de fluidez concluído.

## Próximos passos / critérios em aberto

Medir em hardware real (DPRs e resoluções variadas, WebGL2 e WebGPU), perfil longe do spawn e no centro da praça, 20 min de soak, perfil de GPU/CPU, revisitar batching de atores/props dinâmicos (principalmente cães, motocicleta e pessoas), contatos visuais com sombra barata no low, streaming/chunks e LOD adaptativo. Não fechar issue #18 nem aprovar G2 só por esta amostra.
