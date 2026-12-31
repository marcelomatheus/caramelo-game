# TODO — backlog de implementação
Status de execução: 30/12/2026 — pré-alpha jogável integrada. IDs CAR-NNN são independentes da numeração GitHub. Consulte a issue para task template, escopo e aceite. As caixas de aceite que continuam abertas exigem validação integral; PRs mesclados não implicam que o jogo completo ou o gate de performance foram aprovados.

### Checkpoint
- Integrados ao repositório: CAR-001 (#32), CAR-003 (#33), CAR-004 (#34), CAR-002 (#35), CAR-005 (#36), CAR-008 e CAR-015 (#37). Consulte os PRs para evidências e limitações.
- Parcial no protótipo: CAR-006 controller/câmera; CAR-007 pipeline GLB; CAR-009 modelo procedural; CAR-010 movimentos/ações; CAR-011 NPCs simples; CAR-012–014 interações de missão; CAR-016 timeline; UI, áudio de efeitos e save local; CAR-019 integração e CAR-020 teste end-to-end.
- **Gate de performance aberto:** Chromium headless/SwiftShader, qualidade baixa, 960×540: 4,18 FPS medidos em amostra de 11 frames. Não é benchmark de GPU real. Não aprovar vertical slice final até otimizar e medir em hardware-alvo.
- Próxima onda: perfil de frame, redução de draw calls e custo de sombras, LOD, rig skinned, animações, testes cross-browser/hardware; depois expansão da campanha.
- [Relatório e evidências](qa/PROTOTYPE.md).

## M0

### [CAR-001 (#4)](https://github.com/marcelomatheus/caramelo-game/issues/4) · Lead — Validar stack, renderizador e orçamento de desempenho
- [ ] Implementar: Criar ADR PlayCanvas vs Three.js r188 em cena idêntica com dog skinned, luz, colisor e GLB; testar WebGPU e fallback WebGL2; registrar versões estáveis efetivamente instaláveis, resultados e limitações.
- [ ] Verificar: Relatório com FPS/frame time, draw calls, bytes iniciais e compatibilidade; ADR aprovada; sem prometer FPS não medido.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** nenhuma.
- **Escopo de escrita:** `docs/adr/; benchmarks/; sandbox de benchmark`.

### [CAR-002 (#2)](https://github.com/marcelomatheus/caramelo-game/issues/2) · Platform — Bootstrap do monorepo, CI e build estático
- [ ] Implementar: Vite + TypeScript + React + engine aprovada; pnpm lockfile; scripts dev/build/typecheck/lint/test; GitHub Actions e previews estáticos; fixar versões e adicionar fallback de suporte.
- [ ] Verificar: Checkout limpo instala e compila; CI executa lint/typecheck/test/build; página abre e canvas funciona; README atualizado.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-001 (#4)](https://github.com/marcelomatheus/caramelo-game/issues/4).
- **Escopo de escrita:** `apps/game/; packages/shared/; .github/workflows/; configs raiz`.

### [CAR-003 (#3)](https://github.com/marcelomatheus/caramelo-game/issues/3) · Art — Art bible, catálogo de assets e prototipagem de visual
- [ ] Implementar: Definir formas, paleta, materiais, câmera, iluminação e folha do Caramelo; inventariar kit urbano mineiro, fontes/licenças e variantes. Criar placeholders CC0/originais sem custo; registrar referências sem copiar IP.
- [ ] Verificar: Art bible com vistas e orçamento por classe; manifesto inicial e origem; amostras aprováveis; nenhum gasto sem aval.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** nenhuma.
- **Escopo de escrita:** `docs/art/; assets/manifests/; assets/reference/`.

### [CAR-004 (#1)](https://github.com/marcelomatheus/caramelo-game/issues/1) · Narrative — Roteiro jogável e mapa de missões
- [ ] Implementar: Detalhar os 5 capítulos e epílogo, elenco, diálogo PT-BR, sequência shot-by-shot, objetivos, gatilhos e falhas; garantir arco das ações que reaparecem no final.
- [ ] Verificar: Cada capítulo tem fluxo, locais, missões, cast, objetos, checkpoint e requisitos de animação/áudio; roteiro original consistente.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** nenhuma.
- **Escopo de escrita:** `docs/story/; docs/storyboard/`.

## M1

### [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7) · Platform — Core da engine, serviços e contratos
- [ ] Implementar: Implementar bootstrap/dispose, scene manager, typed event bus, relógio fixed-step com clamp, carregamento de recursos, quality tier e registrador de módulos. Definir contratos no ADR e testes.
- [ ] Verificar: Ciclo load/start/pause/dispose sem listeners órfãos; módulos podem usar mocks; testes de eventos e lifecycle.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-002 (#2)](https://github.com/marcelomatheus/caramelo-game/issues/2).
- **Escopo de escrita:** `apps/game/src/core/; apps/game/src/engine/; packages/shared/`.

### [CAR-006 (#5)](https://github.com/marcelomatheus/caramelo-game/issues/5) · Gameplay — Controller quadrúpede, física e câmera
- [ ] Implementar: WASD/shift/space, caminhada-trote-corrida, aceleração, gravidade, grounded, colisão capsule/sweep, respawn e câmera spring arm com obstrução; testar com modelo placeholder.
- [ ] Verificar: Sem atravessar paredes em cenário teste; rampas/solo e saltos consistentes; câmera recupera posição; input desacoplado; teste replay/20 min manual.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7).
- **Escopo de escrita:** `apps/game/src/gameplay/player/; apps/game/src/camera/; apps/game/src/input/`.

### [CAR-007 (#8)](https://github.com/marcelomatheus/caramelo-game/issues/8) · Art — Pipeline GLB, manifesto e CI de assets
- [ ] Implementar: CLI import/inspect/optimize/validate; Blender headless scripts; Meshopt e KTX2 quando suportados; LOD; checksum, licença, clips, pivôs, escala e budgets; fonte raw separada do runtime.
- [ ] Verificar: GLB fixture passa validação, import e render; rejeita licença ausente/limites inválidos; pipeline funciona offline/sem chave paga; relatório de tamanho e triângulos.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-003 (#3)](https://github.com/marcelomatheus/caramelo-game/issues/3), [CAR-002 (#2)](https://github.com/marcelomatheus/caramelo-game/issues/2).
- **Escopo de escrita:** `packages/asset-pipeline/; tools/blender/; tools/validation/; assets/`.

### [CAR-008 (#6)](https://github.com/marcelomatheus/caramelo-game/issues/6) · World — Blockout e geometria modular de Santa Aurora
- [ ] Implementar: Construir layout compacto: vila, praça, padaria, becos, rotas de perseguição, terreno, checkpoints, collision proxies e marcadores de spawn. Exportar catálogo modular reutilizável.
- [ ] Verificar: Loop de exploração de 5 min sem softlock; proxies e spawn IDs válidos; escala metro; corredor de moto seguro e navegação testável.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-003 (#3)](https://github.com/marcelomatheus/caramelo-game/issues/3), [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7).
- **Escopo de escrita:** `apps/game/src/world/regions/vila/; assets/manifests/world/; content/regions/vila/`.

## M2

### [CAR-009 (#11)](https://github.com/marcelomatheus/caramelo-game/issues/11) · Art — Caramelo final, esqueleto quadrúpede e clips
- [ ] Implementar: Criar/obter modelo original, rig de patas/cauda/orelhas; revisão skinning, idle/walk/trot/run/jump/land/bark/sniff/carry/sit/lie/reactions; LOD, expressão e pivôs. Meshy/Tripo só com aprovação de custo.
- [ ] Verificar: Modelo GLB validado com clips nomeados, orçamento e pé sem deslizamento excessivo; revisão visual frontal/lateral e testes na engine; placeholder claramente marcado se bloqueado.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-003 (#3)](https://github.com/marcelomatheus/caramelo-game/issues/3), [CAR-007 (#8)](https://github.com/marcelomatheus/caramelo-game/issues/8).
- **Escopo de escrita:** `assets/characters/caramelo/; assets/manifests/characters/; tools/blender/rig/`.

### [CAR-010 (#12)](https://github.com/marcelomatheus/caramelo-game/issues/12) · Gameplay — Animation state graph e ações do cão
- [ ] Implementar: Blend locomotion por velocidade, layers faciais/cauda, triggers de latido/faro/pegar/soltar, jump/land, cancelamento e prioridades; separar root motion/controle.
- [ ] Verificar: Transições suaves; ações não travam controller; animações terminam ou cancelam corretamente; suporte a rig fallback.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-006 (#5)](https://github.com/marcelomatheus/caramelo-game/issues/5), [CAR-009 (#11)](https://github.com/marcelomatheus/caramelo-game/issues/11).
- **Escopo de escrita:** `apps/game/src/animation/; apps/game/src/gameplay/actions/`.

### [CAR-011 (#9)](https://github.com/marcelomatheus/caramelo-game/issues/9) · AI — Navmesh, rotinas e memória de reputação dos NPCs
- [ ] Implementar: Navmesh offline ou A* de grafo inicial, FSM (idle, patrol, react, chase, flee, approach), steering, orçamento de frequência, reputação hostil→protetor. NPCs: moto, cães, comerciantes e Miguel.
- [ ] Verificar: NPCs evitam obstáculos, perseguem/perdem alvo e retornam à rotina; limite de update e ausência de chamadas de IA remota; casos unitários e simulação.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7), [CAR-008 (#6)](https://github.com/marcelomatheus/caramelo-game/issues/6).
- **Escopo de escrita:** `apps/game/src/ai/; apps/game/src/gameplay/reputation/`.

### [CAR-012 (#10)](https://github.com/marcelomatheus/caramelo-game/issues/10) · Gameplay — Faro, interação, inventário simples e travessuras
- [ ] Implementar: Faro com filtro e trilhas por tipo/intensidade/tempo; proximidade, linha de visão onde aplicável, pickup/drop; pão, bola, graveto, lixo; eventos sem acoplar HUD.
- [ ] Verificar: Faro alterna feedback; cheiro decai; interação só em faixa válida; itens não duplicam; roubo e reputação produzem eventos; testes.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-006 (#5)](https://github.com/marcelomatheus/caramelo-game/issues/5), [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7).
- **Escopo de escrita:** `apps/game/src/gameplay/scent/; apps/game/src/gameplay/interactions/; apps/game/src/gameplay/inventory/`.

### [CAR-013 (#14)](https://github.com/marcelomatheus/caramelo-game/issues/14) · Gameplay — Perseguição de motos e disputa territorial
- [ ] Implementar: Moto por rota com reação ao cachorro; objetivos de alcance/tempo e cooldown; rosnar, esquiva, intimidação e recuo sem violência gráfica. Falhas reiniciáveis e estados claros.
- [ ] Verificar: Perseguição começa/termina, obstáculos não geram travamento, confronto termina por recuo; checkpoint e testes de estados.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-006 (#5)](https://github.com/marcelomatheus/caramelo-game/issues/5), [CAR-010 (#12)](https://github.com/marcelomatheus/caramelo-game/issues/12), [CAR-011 (#9)](https://github.com/marcelomatheus/caramelo-game/issues/9), [CAR-012 (#10)](https://github.com/marcelomatheus/caramelo-game/issues/10).
- **Escopo de escrita:** `apps/game/src/gameplay/chase/; apps/game/src/gameplay/combat/`.

### [CAR-014 (#16)](https://github.com/marcelomatheus/caramelo-game/issues/16) · World — Arte final do bairro e elenco do vertical slice
- [ ] Implementar: Kit de casas, padaria, praça, bancas, moto, vegetação, lixo, pães, pombos, Trovão, Dona Lourdes, Júnior e Miguel; reutilizar base, materiais e LOD; luz e props diegéticos.
- [ ] Verificar: Cena íntegra em 2 perfis de qualidade, assets com manifesto; sem módulos de gameplay invadidos; screenshot e medição inicial de custo.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-007 (#8)](https://github.com/marcelomatheus/caramelo-game/issues/8), [CAR-008 (#6)](https://github.com/marcelomatheus/caramelo-game/issues/6), [CAR-003 (#3)](https://github.com/marcelomatheus/caramelo-game/issues/3).
- **Escopo de escrita:** `content/regions/vila/; assets/world/vila/; assets/characters/npc/`.

## M3

### [CAR-015 (#15)](https://github.com/marcelomatheus/caramelo-game/issues/15) · Narrative — Runtime data-driven de missões, diálogos e checkpoints
- [ ] Implementar: Implementar IDs versionados, condições/ações, objetivos, estados, eventos, retry/skip e diálogos com legendas. Checkpoint serializa progresso; validadores detectam referências inválidas.
- [ ] Verificar: Testes de transições e retomada; missões carregadas por dados, sem hardcode de capítulos; falhas legíveis; replay sem duplicação.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-004 (#1)](https://github.com/marcelomatheus/caramelo-game/issues/1), [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7).
- **Escopo de escrita:** `apps/game/src/gameplay/missions/; apps/game/src/narrative/; content/schemas/; content/missions/`.

### [CAR-016 (#13)](https://github.com/marcelomatheus/caramelo-game/issues/13) · Narrative — Timeline cinematográfica e integração de câmera
- [ ] Implementar: Sequencer com tracks de câmera, animação, efeitos, áudio e diálogos; clock próprio, easing, skip e transição film/gameplay; preservar input e estado.
- [ ] Verificar: Cinematic executa, pula e restaura controle uma vez; legendas sincronizadas; possui fallback para asset ausente e pós-processamento desligado.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-004 (#1)](https://github.com/marcelomatheus/caramelo-game/issues/1), [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7), [CAR-006 (#5)](https://github.com/marcelomatheus/caramelo-game/issues/5), [CAR-010 (#12)](https://github.com/marcelomatheus/caramelo-game/issues/12).
- **Escopo de escrita:** `apps/game/src/cinematics/; content/cinematics/`.

### [CAR-017 (#17)](https://github.com/marcelomatheus/caramelo-game/issues/17) · UI — HUD, menus, acessibilidade e save local
- [ ] Implementar: Main menu, HUD minimalista, prompts, objetivos, pause, qualidade, volumes, legendas, remapeamento básico; saves versionados localmente, migração e reset explícito; bridge eventos React.
- [ ] Verificar: HUD não atualiza a cada frame; teclado e gamepad básico quando aprovado; preferências persistem; save corrompido é recuperável; testes UI.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7), [CAR-015 (#15)](https://github.com/marcelomatheus/caramelo-game/issues/15).
- **Escopo de escrita:** `apps/game/src/ui/; apps/game/src/persistence/; apps/game/src/settings/`.

### [CAR-018 (#20)](https://github.com/marcelomatheus/caramelo-game/issues/20) · Audio — Áudio espacial, efeitos e trilha original
- [ ] Implementar: Mixer música/SFX/ambiente/voz, ativação por gesto, latidos, motos, passos por material, chuva, ambiente brasileiro e cues narrativos. Música original autorizada, sem reproduzir obras existentes.
- [ ] Verificar: Áudio acompanha posições/eventos, respeita mute/volumes e suspensão; licenças e créditos; sem reprodução automática bloqueada ou vazamento de loops.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-003 (#3)](https://github.com/marcelomatheus/caramelo-game/issues/3), [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7), [CAR-016 (#13)](https://github.com/marcelomatheus/caramelo-game/issues/13).
- **Escopo de escrita:** `apps/game/src/audio/; assets/audio/; assets/manifests/audio/`.

## M4

### [CAR-019 (#19)](https://github.com/marcelomatheus/caramelo-game/issues/19) · Lead — Integração vertical slice: capítulos 1 e prólogo do 2
- [ ] Implementar: Encadear acordar→moto→pão→território→faro→Miguel→lenço; checkpoints, tutorial contextual, narrativa reativa e fim de demo. Integrar branches dos especialistas.
- [ ] Verificar: Playthrough 15–25 min do início ao fim sem softlock, cinemática e saves funcionando; teste humano, issues de regressão e candidatura ao gate G2.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-013 (#14)](https://github.com/marcelomatheus/caramelo-game/issues/14), [CAR-014 (#16)](https://github.com/marcelomatheus/caramelo-game/issues/16), [CAR-015 (#15)](https://github.com/marcelomatheus/caramelo-game/issues/15), [CAR-016 (#13)](https://github.com/marcelomatheus/caramelo-game/issues/13), [CAR-017 (#17)](https://github.com/marcelomatheus/caramelo-game/issues/17), [CAR-018 (#20)](https://github.com/marcelomatheus/caramelo-game/issues/20).
- **Escopo de escrita:** `content/chapters/ch01/; content/chapters/ch02/prologue/; apps/game/src/integration/`.

### [CAR-020 (#18)](https://github.com/marcelomatheus/caramelo-game/issues/18) · QA — Testar e perfilar a vertical slice
- [ ] Implementar: Automatizar início, controles, missões, save, pause, quality, fallback e erros; medir desktop e hardware real disponível, frame times, draw calls, transfer, heap e soak 20 min; registrar limitações.
- [ ] Verificar: Relatório com metas vs medidas, nenhum bug bloqueante, build reproduzível e decisão go/no-go para ampliar campanha.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-019 (#19)](https://github.com/marcelomatheus/caramelo-game/issues/19).
- **Escopo de escrita:** `tests/e2e/; tests/perf/; docs/qa/`.

## M5

### [CAR-021 (#24)](https://github.com/marcelomatheus/caramelo-game/issues/24) · World — Expansão modular: feira, campo, becos, córrego e centro comunitário
- [ ] Implementar: Construir regiões por kits, rotas alternativas, pontos de interação, colliders e navmesh; variantes seco/molhado/noite e bloqueios narrativos; preservar orçamento de streaming.
- [ ] Verificar: Todas as regiões têm spawn, entrada/saída, checkpoint e navegação validada; sem carregamento integral da cidade; aprovação visual por setor.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-020 (#18)](https://github.com/marcelomatheus/caramelo-game/issues/18), [CAR-007 (#8)](https://github.com/marcelomatheus/caramelo-game/issues/8), [CAR-014 (#16)](https://github.com/marcelomatheus/caramelo-game/issues/16).
- **Escopo de escrita:** `content/regions/{feira,campo,comercial,corrego,abrigo}/; assets/world/`.

### [CAR-022 (#21)](https://github.com/marcelomatheus/caramelo-game/issues/21) · Platform — Streaming de regiões, clima e qualidade adaptativa
- [ ] Implementar: Ciclo load/preload/activate/unload, ref-count, fronteiras e cancelamento; chuva, poças, neblina, dia/noite e iluminação pré-calculada; resolução dinâmica e perfis.
- [ ] Verificar: Transições sem softlock ou recursos órfãos, reentrada estável; perfil baixo desliga pós-processos caros; medir antes/depois.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-020 (#18)](https://github.com/marcelomatheus/caramelo-game/issues/18), [CAR-005 (#7)](https://github.com/marcelomatheus/caramelo-game/issues/7), [CAR-008 (#6)](https://github.com/marcelomatheus/caramelo-game/issues/6).
- **Escopo de escrita:** `apps/game/src/world/streaming/; apps/game/src/world/weather/; apps/game/src/engine/quality/`.

### [CAR-023 (#23)](https://github.com/marcelomatheus/caramelo-game/issues/23) · AI — NPCs avançados, companheiro e obstáculos dinâmicos
- [ ] Implementar: Trovão como companion com follow/wait/recovery; rotinas por região e estado narrativo; multidão econômica e perigos ambientais cartoon sem dano gráfico.
- [ ] Verificar: Companheiro não bloqueia passagem, chega ao checkpoint ou se recupera; NPCs fora de zona dormem; testes de estado.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-020 (#18)](https://github.com/marcelomatheus/caramelo-game/issues/18), [CAR-011 (#9)](https://github.com/marcelomatheus/caramelo-game/issues/9).
- **Escopo de escrita:** `apps/game/src/ai/; apps/game/src/gameplay/companion/`.

### [CAR-024 (#22)](https://github.com/marcelomatheus/caramelo-game/issues/22) · Narrative — Capítulo 2 — Uma amizade improvável
- [ ] Implementar: Miguel divide lanche, acompanhamento à escola, bola e brincadeiras; cenas de afeto, rotina e lenço azul; sincronizar objetivos e diálogos com NPCs.
- [ ] Verificar: Capítulo completo após ch01; por checkpoint e replay; ao menos 3 interações significativas estabelecem vínculo, sem exigir cutscene longa.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-020 (#18)](https://github.com/marcelomatheus/caramelo-game/issues/18), [CAR-004 (#1)](https://github.com/marcelomatheus/caramelo-game/issues/1).
- **Escopo de escrita:** `content/chapters/ch02/; content/cinematics/ch02/`.

## M6

### [CAR-025 (#25)](https://github.com/marcelomatheus/caramelo-game/issues/25) · Narrative — Capítulo 3 — A noite em que tudo mudou
- [ ] Implementar: Tempestade, abrigo, manhã vazia, bolinha vermelha como pista, faro e travessia de ruas interditadas; tensão e recuperação em checkpoints.
- [ ] Verificar: Capítulo com progressão e versão de chuva performática; faro identifica pista; caminho sem softlock; transição para ch04.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-021 (#24)](https://github.com/marcelomatheus/caramelo-game/issues/24), [CAR-022 (#21)](https://github.com/marcelomatheus/caramelo-game/issues/21), [CAR-024 (#22)](https://github.com/marcelomatheus/caramelo-game/issues/22), [CAR-026 (#27)](https://github.com/marcelomatheus/caramelo-game/issues/27).
- **Escopo de escrita:** `content/chapters/ch03/; content/cinematics/ch03/`.

### [CAR-026 (#27)](https://github.com/marcelomatheus/caramelo-game/issues/27) · Gameplay — Travessia em terreno inundado e desafios contextuais
- [ ] Implementar: Zonas de água com limites/feedback, obstáculos, passagem estreita, checagem de segurança e recuperação; não simular física de fluidos cara.
- [ ] Verificar: Falha nunca apaga progresso; sem clipping através de barreiras; testes de geometria e eventos; utilizado em ch03/ch04.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-021 (#24)](https://github.com/marcelomatheus/caramelo-game/issues/24), [CAR-022 (#21)](https://github.com/marcelomatheus/caramelo-game/issues/21), [CAR-006 (#5)](https://github.com/marcelomatheus/caramelo-game/issues/5), [CAR-012 (#10)](https://github.com/marcelomatheus/caramelo-game/issues/10).
- **Escopo de escrita:** `apps/game/src/gameplay/traversal/; apps/game/src/gameplay/hazards/`.

### [CAR-027 (#26)](https://github.com/marcelomatheus/caramelo-game/issues/26) · Narrative — Capítulo 4 — Do outro lado da cidade
- [ ] Implementar: Feira, campo, ponte, pistas de lenço, resgate de Trovão e cooperação; criar 1 caminho principal e alternativas localizadas.
- [ ] Verificar: Objetivos e checkpoints funcionam com/sem ajuda opcional; Trovão recuperável; retorno de mecânicas aprendidas, transição ao abrigo.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-021 (#24)](https://github.com/marcelomatheus/caramelo-game/issues/24), [CAR-023 (#23)](https://github.com/marcelomatheus/caramelo-game/issues/23), [CAR-025 (#25)](https://github.com/marcelomatheus/caramelo-game/issues/25), [CAR-026 (#27)](https://github.com/marcelomatheus/caramelo-game/issues/27).
- **Escopo de escrita:** `content/chapters/ch04/; content/cinematics/ch04/`.

### [CAR-028 (#28)](https://github.com/marcelomatheus/caramelo-game/issues/28) · Narrative — Capítulo 5 e epílogo — O caminho de casa
- [ ] Implementar: Júnior ajuda, abrigo com multidão econômica, faro/latido identifica Miguel, reencontro cinematográfico; casa, lenço e callback à moto. Créditos com fontes/licenças.
- [ ] Verificar: Campanha chega a créditos e permite retorno ao menu; final original completo, sem asset obrigatório provisório; checkpoints e skip funcionam.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-021 (#24)](https://github.com/marcelomatheus/caramelo-game/issues/24), [CAR-023 (#23)](https://github.com/marcelomatheus/caramelo-game/issues/23), [CAR-027 (#26)](https://github.com/marcelomatheus/caramelo-game/issues/26), [CAR-016 (#13)](https://github.com/marcelomatheus/caramelo-game/issues/13), [CAR-018 (#20)](https://github.com/marcelomatheus/caramelo-game/issues/20).
- **Escopo de escrita:** `content/chapters/ch05/; content/chapters/epilogue/; content/cinematics/finale/`.

## M7

### [CAR-029 (#31)](https://github.com/marcelomatheus/caramelo-game/issues/31) · UI — Controles mobile, gamepad e polish de UX
- [ ] Implementar: Joystick e botões touch responsivos; gamepad, feedback, preferências de redução de movimento, contraste, opções de legenda e onboarding; revisão de textos PT-BR.
- [ ] Verificar: Fluxo de início ao fim com teclado; touch/gamepad testados em dispositivos disponíveis e limitações documentadas; não bloquear lançamento desktop por hardware sem suporte.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-020 (#18)](https://github.com/marcelomatheus/caramelo-game/issues/18), [CAR-017 (#17)](https://github.com/marcelomatheus/caramelo-game/issues/17), [CAR-028 (#28)](https://github.com/marcelomatheus/caramelo-game/issues/28).
- **Escopo de escrita:** `apps/game/src/input/mobile/; apps/game/src/ui/; apps/game/src/input/gamepad/`.

### [CAR-030 (#30)](https://github.com/marcelomatheus/caramelo-game/issues/30) · QA — Teste de campanha completa, performance e regressão
- [ ] Implementar: Playthrough de todos capítulos e epílogo, saves antigos/corrompidos, checkpoint, skip, navegação, stress de regiões, benchmarks em perfis e matriz browser; verificar licenças e build estático.
- [ ] Verificar: Zero P0/P1 abertos, relatório com hardware/browser e medidas reais, aprovação do orquestrador, todos assets finalizados/licenciados.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-028 (#28)](https://github.com/marcelomatheus/caramelo-game/issues/28), [CAR-029 (#31)](https://github.com/marcelomatheus/caramelo-game/issues/31), [CAR-022 (#21)](https://github.com/marcelomatheus/caramelo-game/issues/21), [CAR-026 (#27)](https://github.com/marcelomatheus/caramelo-game/issues/27).
- **Escopo de escrita:** `tests/; docs/qa/; benchmarks/`.

### [CAR-031 (#29)](https://github.com/marcelomatheus/caramelo-game/issues/29) · Lead — Release candidate e publicação do jogo web
- [ ] Implementar: Consolidar changelog e créditos, build otimizado com hash/CDN, cache e roll-back, instruções deploy; publicar só com aprovação explícita do ambiente/destino.
- [ ] Verificar: Build RC reproduzível, URL de preview verificada, smoke em ambiente final, plano de rollback, release notes e decisão de lançamento.
- [ ] PR revisado, CI e integração confirmados; atualizar issue.
- **Depende de:** [CAR-030 (#30)](https://github.com/marcelomatheus/caramelo-game/issues/30).
- **Escopo de escrita:** `.github/workflows/; docs/release/; README.md`.

