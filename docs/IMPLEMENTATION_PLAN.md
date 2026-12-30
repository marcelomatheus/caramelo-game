# Plano de implementação — coordenação dos subagentes
Status: planejamento. Backlog completo em [TODO.md](TODO.md) e [Issues](https://github.com/marcelomatheus/caramelo-game/issues). O usuário solicita um plano; execução de código, assets e deploy começa somente após autorização. 
## Papéis lógicos (não residentes)
| Papel | Responsabilidade | Ownership |
|---|---|---|
| Lead | contratos, scheduling, review, integração e release | docs/adr, composition root, TODO, integration |
| Platform | bootstrap, core, infra, stream/quality | engine/core/shared, workflow (delegado) |
| Gameplay | controller/camera, ações, faro, chase, confronto/travessia | gameplay/player/actions/scent/interactions/chase/combat/traversal e input/camera |
| Art | art bible, rigging, pipeline GLB | assets/manifests, characters/caramelo, tools, asset-pipeline |
| World | level design, modularidade, regiões e NPCs visuais | content/regions, assets/world e NPC assets |
| AI | navegação, rotinas, reputação, companion | ai, gameplay/reputation/companion |
| Narrative | roteiro, missões, cinemas e capítulos | narrative/cinematics/gameplay/missions, content/chapters |
| UI | interface, persistência, acessibilidade | ui/settings/persistence/mobile/gamepad |
| Audio | mixer, SFX, música original, cues | audio e assets/audio |
| QA | validação independente (sem consertar código alheio) | tests, benchmarks, docs/qa |

## Concorrência realista e regras
Até 3 subagentes + Lead por rodada. O Lead preenche o prompt de [AGENTS.md](../AGENTS.md), reserva paths e só escala tasks com dependências integradas. Agentes são reatribuídos a novas especialidades conforme encerram entregas. Não criar 10 agentes simultâneos. O calendário estimado de 12 semanas serve só como horizonte do vertical slice e não é promessa. Campanha completa depende de G2 e de capacidade/arte.

## Ondas / gates e escala (tarefas por ID, links no TODO)
| Onda | Execução, lotes possíveis (até 3 workers) | Saída |
|---|---|---|
| M0 descoberta | Lead 001 + Art 003 + Narrative 004 em paralelo; depois Platform 002 após ADR | G0 stack/contratos de direção aprovados, CI inicial |
| M1 protótipo | Platform 005 + Art 007; depois Gameplay 006 e World 008 quando core mergeado | G1 player/câmera/GLB/blockout jogáveis |
| M2 jogo sistêmico | Art 009, AI 011, Gameplay 012; World 014 quando slot; Gameplay 010 após hero, 013 após 010/011/012 | sistemas e bairro integráveis |
| M3 narrativa/interface | Narrative 015 e 016 **sequenciais** no mesmo papel ou workers com paths isolados; UI 017 após 015; Audio 018 após 016 | missões, cinemáticas, HUD e áudio |
| M4 vertical slice | Lead 019 e QA 020 em sequência | G2 demo 15–25 min testada e go/no-go |
| M5 expansão | World 021, Platform 022, AI 023 em paralelo; Narrative 024 no próximo slot | regiões, clima/stream e ch02 |
| M6 campanha | Gameplay 026 antes de Narrative 025; 025 → 027 → 028. QA parcial por capítulo, revisões de arte por região | G3 campanha do início aos créditos |
| M7 finalização | UI 029, QA 030 após 029, Lead 031 após G3/QA | G4 RC e decisão de lançamento |

Sequência é exemplo; dependências formais do TODO prevalecem. Tasks com dependência de rodada posterior (ch03 depende de travessia CAR-026) não começam antes dela. Em cada lote, resolver bloqueios e ownership antes de iniciar outro agente. Reaproveitar slots ociosos apenas para trabalho desbloqueado. 
## Critical path
CAR-001 → 002 → 005 → 006 → 010/013 → 019 → 020 → 021/022/026 → 025 → 027 → 028 → 029 → 030 → 031. Arte 003→007→009 e narrativa 004→015/016 são caminhos que convergem; atraso pode bloquear integração. Não estimar data de fim até medir tempo de asset e programação.
## Gates e qualidade
- G0: ADR com teste idêntico PlayCanvas/alternativa, versão/compatibilidade, art bible preliminar, roteiro e CI; decisão Lead.
- G1: core lifecycle, controller e câmera, import e blockout testável; dados e contratos validados.
- G2: CAR-019/020, 15–25 min alvo, bug P0/P1 zero e relatório real, aceite visual. Se falhar, backlog de correções antes de campanha.
- G3: CAR-028, todos capítulos e epílogo com checkpoints/skip, licenças preliminares, playthrough registrado.
- G4: CAR-030/031, confirmação de target, release build/hash, smoke, créditos e rollback. Release/publicação externa só autorizada.
## Status e triagem
Issue open = não concluída; TODO checkbox só após merge + verificação. READY quando deps concluídas e gate aberto. DOING = PR/worktree ligada; BLOCKED = causa verificável + alternativa; REVIEW = PR e evidência; DONE = DoD. P0 crash/não inicia/progresso bloqueado; P1 perda de save, missão quebrada, falha crítica de controles, licença inválida/segredo; P2 visual/perf não bloqueante; P3 polish. Não mascarar falhas com mocks na versão final. 
## Revisão e estratégia Git
Feature branches a partir de main validada; worktree por task; PR com CAR-ID, Closes #issue, descrição, teste e captura. Lead revisa contra critérios, usa CI, squash quando apropriado, atualiza backlog e testa build integrado. Se não houver acesso a Git/worktree, registrar bloqueio: não simular PR. 
