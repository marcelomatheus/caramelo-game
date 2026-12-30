# CAR-004 — Mapa de missões, checkpoints e recuperação

Especificação de dados, não código. IDs canônicos seguem `docs/NARRATIVE.md`; pontos de região e IDs técnicos abaixo são **propostas a registrar** no contrato CAR-005/008/015/016. Um objetivo = evento + filtro + contagem, com gatilho narrativo configurado por ordem. Os eventos existentes de ARCHITECTURE.md não são alterados aqui; marcadores e ações contextuais adicionais estão na seção “Pedidos de contrato”.

## Semântica da campanha

- Só uma missão principal ativa. Entrar em uma zona fora de ordem não completa objetivos de missões futuras. Encadeamento por pré-requisito e capítulo; reentrada não duplica efeitos.
- Checkpoint é escrita durável de missão concluída + flags + reputação; item temporário reposto pelos spawns, nunca duplicado. Após load, reativar apenas missão seguinte e rebuild idempotente dos gatilhos. Checkpoints não podem apontar para área em risco ou câmera bloqueada.
- Fuga, timeout, queda e saída de região: mostrar “Tente de novo” e retornar ao checkpoint seguro ou reiniciar objetivo local. Não apagar inventário narrativo nem reduzir reputação por repetir. Nenhum tempo obrigatório para explorar fora da perseguição. A missão pode ser abandonada para explorar e retomada sem softlock.
- Atores de missão desviados voltam a âncora/rota idempotente ao reentrar ou retry; pistas essenciais sempre reaparecem (scent/reputation independentes). Legenda/ícone independente de cor e som.
- TODA cinemática pulável conclui o mesmo efeito que seu fim natural; serializar apenas após end/skip; restaurar câmera, input e clock. Persistir flag para evitar reencenar por acidente no continue.
- Persistir `scarf.attached` após ch02.scarf; `trovão.safe` após resgate; `storm.after` ao cruzar; `miguel.reunited` após final; títulos/textos em PT-BR. Os nomes exatos das flags podem ser acomodados pelo schema sem trocar IDs das missões.

## G2 — vertical slice (ordem, detalhamento operacional)

| ID / dependência | Início / spawn seguro | HUD e condição objetiva | Fim / checkpoint | Falha/retry e estado |
|---|---|---|---|---|
| ch01.wake / ∅ | nova partida, cena `cin.opening`; `spawn.vila.wake` | “Explore a rua” → cruzar `zone.vila.pracaEntry`; evento de zona proposto | `cp.ch01.awake` / rua central; habilita rota moto | queda → respawn.wake; cancelar abertura não desativa controle |
| ch01.chase / wake | moto Júnior habilitada em `route.vila.moto`; ao aproximar da rua | “Corra atrás da moto”; permanece em raio seguro (sugestão 6m por 2s, calibrar) e alcança o fim de rota; `chase.finished {targetId: npc.junior, outcome: success}` | `cp.ch01.chase` / praça | timeout ~30–45s, contato/saída só retry; rearmar moto em seu start ao voltar ao marker; indicador textual |
| ch01.bread / chase | pão disponível em `spawn.padaria.pao`; área padaria | “Pegue um pão e saia da padaria” → `item.picked {itemId: prop.pao}` + passar `zone.padaria.exit` com pão carregado | `cp.ch01.bread` / calçada; fama travessa aplicada uma vez, item consumido/descartado ao fim | pão perdido, fora de zona, já consumido → recuperar na âncora (uma instância, não duplicar); não exigir pontuação de reputação |
| ch01.territory / bread | Trovão em `spawn.terreno.trovao` | “Lata a uma distância segura; recue” → latido em alvo/proximidade, oponente recua e `territory.resolved {npcId: npc.trovao,outcome: retreat}`; não causar dano | `cp.ch01.territory` / portão | sair da zona, timeout opcional → Trovão volta estado territorial e objetivo reativa ao aproximar |
| ch01.scent / territory | rastro `scent.bola` ativo, banco/canteiro | “Siga o cheiro da bola” → `scent.detected {scentId: scent.bola}` quando chegar rastro final; pegar bola opcional para ch02.meet | `cp.ch01.scent` / canteiro; bolinha disponível | se bola perdida recolocar; trilha pode ser reexibida Q ilimitado; sem pista obrigatória invisível |
| ch02.meet / scent | Miguel ativo em `spawn.praca.miguel`; aproximação/Interagir (E) | “Conheça Miguel”; `cin.meet` inicia, `cinematic.finished {id: cin.meet}` incluindo skip conclui | `cp.ch02.meet` / calçada; flag `friendship.met`; G2 encerra demo com botão voltar/continuar só se campanha disponível | bola não necessária fisicamente; mensagem de atenção e retry caso cena falhe; cena restaura input e flag apenas uma vez |

**Eventos de teste esperados:** wake não completa sem entrada da praça; latir longe de Trovão não completa; pegar pão e soltá-lo antes da saída não completa; retry da moto preserva wake; repetir pulo de cena não duplica flag nem diálogo. Em continue em `cp.ch01.bread`, spawn seguro fora da padaria e seguinte territory ativa; em continue no fim da demo, mostrar tela de fim de demo sem avançar runtime não implementado.

## Campanha depois de G2

| ID / depende | Gatilho e objetivo(s) | Conclusão / checkpoint seguro | Recuperação |
|---|---|---|---|
| ch02.routine / meet | encontro próximo dia → acompanhar Miguel até `zone.escola.portao`, pegar/deliver bola, depois graveto/brincar (subobjetivos) | `cp.ch02.escola`, `cp.ch02.bola`, `cp.ch02.routine` | caminho de escola só rua/calçada; Miguel espera em pontos; refazer pickup se item perdido; cada subetapa persistente |
| ch02.scarf / routine | interação com Miguel no portão dispara `cin.scarf` | `cinematic.finished`, `cp.ch02.scarf`, flag do lenço | restaurar modelo/acessório visual se load; skip e fim mesmos efeitos |
| ch03.shelter / scarf | `cin.storm` modifica clima/região; chegar a `zone.vila.abrigo` | `cp.ch03.shelter` / toldo protegido | retornar para área coberta; option reduzir flashes/camera shake; sem contagem regressiva severa |
| ch03.missing / shelter | amanhecer, `cin.absence` em portão; detectar `scent.bola.posstorm`, seguir até pista de rota | `cp.ch03.missing` / rua seca | repetir rastro recuperável, Lourdes pode dar pista textual de backup |
| ch03.cross / missing | seguir rua alta até `zone.corrego.saida`, travessia de rota estável | `cp.ch03.cross` / entrada da feira | água/barro interditados; queda respawn na margem segura; sem afogamento |
| ch04.market / cross | investigar pontos na feira, reconhecer pista `scent.market` ou interagir com feirante | `cp.ch04.market` / campo | caminho alternativo sinalizado e pista reapresentada |
| ch04.rescue / market | chegar a portão de Trovão; latir/perceber, interagir com acessível mecanismo; `cin.rescue` | `cinematic.finished`, `cp.ch04.rescue` / terreno seguro; flag Trovão salvo, companion ativo | trocar posição Trovão/portão para âncora; caminho até interação sempre navegável |
| ch04.bridge / rescue | Trovão acompanha; chegar a dois marcadores, então setor central com companheiro recuperado | `cp.ch04.bridge` / comércio; desativar companheiro após despedida | companion recover seguro se preso, latido chama, sem timeout obrigatório |
| ch05.rider / bridge | Júnior reconhece lenço; seguir moto a baixa velocidade até `zone.abrigo.entrada` | `cp.ch05.rider` / entrada do abrigo | Júnior espera nos waypoints e retorna ao checkpoint, aproximação nunca exige contato |
| ch05.find / rider | detectar rastro familiar `scent.miguel`; investigar áreas; latido no raio final | `cp.ch05.find` / corredor do abrigo | pista e interação mantidas, Voluntária dá indicação de fallback |
| ch05.reunion / find | chegar a `zone.abrigo.reunion`; `cin.reunion` | `cp.ch05.reunion`, flag Miguel reunido | skip ou fim dispara uma vez; restaurar relógio/input |
| epilogue.home / reunion | novo dia em casa, `cin.homeOpening`; sair ao portão; `cin.homeFinal` | `cp.epilogue.home`, campanha concluída, créditos/menu | continue final → menu/créditos com progresso; não reativar ameaça nem destruir save |

## Pedidos de contrato a Lead / CAR-005, CAR-015

Eventos existentes suficientes: `chase.finished`, `item.picked/dropped/consumed`, `territory.resolved`, `scent.detected`, `cinematic.finished`, `player.action`, `mission.updated`, `checkpoint.reached`, `region.entered`. **Não usar player.action como prova de sucesso contextual**: latir sozinho em qualquer local não significa intimidação, E sozinho não significa entrega. Adaptadores devem confirmar alvo, zona, distância e estado de item antes de emitir o resultado qualificado.

Pedidos de eventos ou abstração equivalente (Lead define nomes/shape antes de consumir):
- `zone.entered { zoneId, entityId }`: marcador/trigger de missão; emitir apenas na transição fora→dentro; player ou companion identificável. Não confundir com região inteira.
- `interaction.completed { interactionId, targetId? }`: a ação foi validada pela proximidade e estado, não mero botão.
- `item.delivered { itemId, targetId }`: transição world/carried/consumed idempotente; em load, derivar estado conforme checkpoint.
- `companion.arrived { npcId, zoneId }`: para travessia cooperativa, companion recovery também pode produzir chegada válida no ponto seguro.
- Para pão, validar `zone.entered` com item realmente carregado (consulta porta de inventário/guard serializável); se mecanismo preferir, emitir evento de fuga qualificado.
- Gatilho replay de cinematic: `onStart play(id)` e evento finish; skip ou erro recuperável nunca deixam input desabilitado.
- Registrador de marcadores e spawns em JSON por região. Ponto inválido é erro de validação offline; fallback seguro em runtime sinalizado por log e retorno ao checkpoint.

## QA narrativo mínimo

1. Nova partida até G2, confirma missão/objetivo e checkpoint em cada passagem. Testar sem áudio.
2. Fechar/reabrir após cada checkpoint e dentro de uma tarefa. Continuar no checkpoint; aceitar reiniciar tarefa local, não capítulo inteiro.
3. Forçar timeout de perseguição, confronto e perda de pão; repetir até concluir sem duplicar flags ou itens.
4. Tentar gatilho adiantado da padaria, território, bola e Miguel; não avançar indevidamente.
5. Pular abertura e encontro; câmera/input/HUD corretos, flags únicas. Testar escape/pausa durante cutscene.
6. Concluir campanha com reputação baixa e alta; não existem requisitos opcionais obrigatórios. Perda de pista/companheiro resolvida por recovery.
7. Reduzir movimento/desligar som, testar legibilidade (id/ícone/texto); não depender de cores.
