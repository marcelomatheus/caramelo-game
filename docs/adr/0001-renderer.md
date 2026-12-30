# ADR 0001 — renderizador: PlayCanvas com WebGL2 como baseline

- CAR-001 / issue #4; 30/12/2026.
- Estado técnico: **recomendado para aprovação do Lead**.
- Decisão: PlayCanvas **2.25.0**, Vite **8.4.6**, Node 24 LTS usado na execução. WebGL2 obrigatório no protótipo; adicionar tentativa WebGPU baseada em capability/device real e fallback verificado.

## Experimento reproduzível

O benchmark em [benchmarks/renderers](../../benchmarks/renderers/) instala versões fixadas de PlayCanvas 2.25.0 e Three.js 0.188.0, Vite 8.4.6 e Playwright 1.66.1. O browser padrão é a distribuição Linux @sparticuz/chromium 158.0.1 (lockfile), porque o wrapper /usr/bin/chromium não encontra /usr/lib/chromium/chromium no ambiente de desenvolvimento. GLB original criado com Blender 4.3.2 (script incluído): 146336 bytes, um skin, cinco ossos, clip run, 1176 triângulos. Não representa o personagem definitivo; não contém IP de terceiros. 

Cena sintética comum: plano, 40 caixas em grade, um cão quadrúpede skinned reproduzindo run, uma luz direcional e ambiente, mesma posição e FOV de câmera, sem antialias e sem sombras. 1668 triângulos nominais (1176 + 41 caixas × 12); caixa representa volume estático visual, sem simular física/colliders nesta etapa. A engine mede 1,5s de warm-up e 3,5s de requestAnimationFrame, em viewport 960×540, DPR 1. Resultado transferBytes soma navigation/resource transferSize em contexto limpo, servido por Vite preview após build. Não equivale a GPU frame-time nem transferência real em CDN. Não houve throttle/repetições suficientes para inferência estatística.

### Resultados observados em build de produção

Linux x86_64, Chromium 158.0.8127.0, headless, ANGLE Vulkan / SwiftShader (software), sem GPU física:

| Engine / backend efetivo | Frames | FPS médio aprox. | P50/P95 frame ms | Draw calls | Triângulos nominais | Bytes transferidos |
|---|---:|---:|---:|---:|---:|---:|
| PlayCanvas / WebGL2 | 211 | 60 | 16,7 / 16,7 | 42 | 1668 | 906616 |
| Three.js / WebGL2 | 211 | 60 | 16,7 / 16,7 | 42 | 1668 | 357820 |

Os dois carregaram 1 clip e reportaram **zero erros de console** no fluxo WebGL2; imagens registradas no diretório captures. Three mediu 1668 triângulos. PlayCanvas frame.primitives reportou 0 no instante amostrado, portanto **não** usar esse contador como medida de triângulos; número da tabela é calculado pela geometria equivalente. A API navigator.gpu existe no Chromium, mas a inicialização WebGPU genuína não foi estabelecida: PlayCanvas retornou deviceType webgl2 e Three.WebGPURenderer relatou backend WebGL2. Benchmark rejeitou explicitamente ambos como teste WebGPU e registrou erro de capability (não é erro do modo WebGL2). A tentativa não comprova suporte WebGPU em hardware.

Logs brutos: [results.jsonl](../../benchmarks/renderers/results.jsonl). O build do benchmark passou. Vite alertou chunks >500kB (esperado no benchmark com duas engines; não embarcar Three no jogo).

## Motivação

Desempenho sintético limitado pelo refresh de software, sem diferença confiável; Three transferiu menos bytes. Escolher PlayCanvas não é afirmar superioridade de FPS. PlayCanvas oferece composição de entidades, componentes, gerenciamento de GLB, animation state graphs e física integrada como extensão. Isso reduz implementação de infraestrutura do jogo e favorece entregas curtas. Seu bundle maior ainda está dentro da meta inicial proposta de 10 MB. O orçamento e instruções de perfil baixo serão reavaliados com assets reais no G1/G2.

## Consequências

- Não importar Three no runtime do jogo; benchmark separado, dependências/fonte/GLB próprias.
- Node 24 LTS verificado neste host; revisar Node 26 LTS quando runner efetivamente disponível. Fixar versões com lockfile.
- G1/G2 devem medir em GPU real e navegadores compatíveis, incluir load frio, shaders, física, streaming, iluminação, cenas com NPC, soak e memória. Não garantir 60 FPS em dispositivos sem teste real.
- Inicializar WebGL2 com tratamento de falhas e mensagem de incompatibilidade; tentativa WebGPU precisa validar backend efetivo, tratar rejeição e voltar ao WebGL2, não apenas testar navigator.gpu.
- Usar modelos originais/CC0 revisados. GLB proxy do benchmark não é entrega de arte. Sem serviços pagos acionados.
