# CAR-010 — rig jogável e graph de animação

**Estado:** integração funcional do rig protótipo de CAR-009 (sem aceite final de arte). Mantém a API de `createCaramelo(app, name?, variant?)` e a entidade raiz do controller; Y para cima, +Z frente, metros, origem no chão. Nenhuma modificação no GLB original.

## Runtime
- Vite carrega o GLB original por URL versionada (460.900 bytes, arquivo separado do JS); o menu/jogo começa com o cão procedural. Fetch abortável, validação de cabeçalho, clips e ossos, substituição visual somente após o grafo estar pronto. Falha deixa o fallback jogável sem bloquear missões. Trovão conserva a aparência procedural distinta.
- Grafo PlayCanvas de locomotion 1D: idle (`0`), walk (`1,35`), trot (`3,35`), run (`6,5 m/s`), sincronização de fases; estados jump e land com crossfade. A física permanece a única fonte da posição e rotação da entidade raiz. O rig contém animações in-place com bob visual.
- Camada Expression com curvas selecionadas de pescoço, cabeça, mandíbula, orelhas e cauda; faro/pegar-carregar não sobrescrevem as patas. Latido tem duração delimitada e reentrada por mudança de pose. Jump/land cancelam a expressão concorrente. Feliz aciona `react` uma vez, em vez de reiniciar a cada frame.
- O jogo avança o relógio de animação somente via `DogVisual.update`; pausa congela a animação manual juntamente com a simulação. Descarte aborta download, destrói instância e libera container/assets subordinados. O visual procedural oculto permanece em memória como fallback de inicialização.
- Acessório azul permanece pela mesma API `setScarf(boolean)` e acompanha o osso neck. `update(dt, speed, pose)` aceita também `land` e `carry`; chamada antiga com jump retorna via land ao fim da pose. `carry` deve representar item realmente carregado (não progresso de missão). Esse estado visual não implementa inventário/pegar/soltar por si só.

## Testes
```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

O smoke pede ambiente de desenvolvimento, para inspecionar o handle de diagnóstico já existente (não incluído no build de produção). Playwright/Chromium disponíveis localmente; sem dependência nova no lockfile.

```sh
pnpm --filter @caramelo/game exec vite --host 127.0.0.1 --port 43809 --strictPort
# Outro terminal, mesma rede local:
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs CHROMIUM_PATH=/path/to/chromium \
  node apps/game/src/animation/rig-smoke.mjs
```

`QA_URL` altera a URL de teste; `RIG_QA_OUTPUT` direciona JSON e capturas (default `/tmp/caramelo-rig-smoke`). O teste utiliza controles reais para correr, farejar, latir, saltar e pausar; inspeciona juntas e estados do grafo, alterna o acessório pela API visual, confirma descarte e injeta falha HTTP do GLB para verificar fallback.

## Limites
- Apenas o herói usa o asset skinned; não compartilhar a mesma instância de container entre vários heróis sem uma camada de referência de assets.
- Sem IK/foot-lock, LODs, blendshapes faciais ou arte final; as malhas são partes sobrepostas e a passada é aproximada. O grafo usa mandíbula e ossos, não morphs. Alguns clips exigem refinamento visual e teste com hardware real.
- O carregamento independente do modelo acrescenta uma requisição local ao primeiro acesso; não foi medido ganho de FPS neste trabalho. O gate de performance continua em CAR-020.
- A licença/origem e manifesto permanecem em `assets/manifests/characters/caramelo-rig.json`: material original e procedural, sem serviço pago ou ativos de terceiros.

### Evidência desta implementação
- Chromium 158.0.8127.0, headless, SwiftShader/WebGL2, viewport 960×540. WebGPU sem adaptador neste ambiente (aviso esperado).
- 12 verificações de navegador concluídas: skin com 3 mesh instances, transformação real de junta ao correr, camada de faro em movimento, início e fim do latido, jump, land, retorno à locomoção, acessório, relógio congelado na pausa, descarte; segundo contexto com GLB HTTP 503 intencional confirmou movimentação do fallback. Nenhum erro de página/console no fluxo normal, nenhum erro de página no fallback.
- [Registro JSON da execução](rig-runtime-evidence/result.json) e [captura do menu](rig-runtime-evidence/menu-rig.png).
- Lint (2 avisos preexistentes), typecheck, 34 testes unitários e build de produção aprovados. Aviso de chunk JS grande permanece.
