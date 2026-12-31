# CAR-011 — Navegação e comportamento local dos NPCs

## Implementação
- `NavigationGrid` implementa o contrato `NavigationPort`: A* determinístico com vizinhança de oito direções, cache de arestas, suavização por visibilidade e teste de segmento contra AABBs expandidas. O grafo usa os proxies estáticos da vila; paredes e cercas finas não podem ser atravessadas mesmo quando ficam entre centros das células.
- `NpcDirector`: FSM independente da engine (idle, patrol, react, chase, flee, approach e return), movimento planar por waypoints, percepção por distância e linha de visão, memória breve do último alvo visível, cooldown de estímulos e retorno à rotina. Atores ancorados pela missão podem reagir visualmente sem abandonar marcadores; recuo roteirizado libera o ator, depois ancora na nova posição.
- Orçamento inicial: decisão por NPC a cada 200 ms (escalonada entre agentes), replanejamento em 650 ms quando alvo se desloca ou rota falha; a cada transição de estado a rota é invalidada. Movimento é integrado no fixed tick; sem IA remota, rede, WASM ou novas dependências.
- Reputação determinística por ID, clamp inteiro [-100, 100], faixas hostil / desconfiado / neutro / amigável / protetor. Atores desconhecidos não recebem reputação; estímulos fora do alcance e repetidos em cooldown são rejeitados. O snapshot serializável pode ser persistido pelo composition root via contrato de save.

## Consumo pelo composition root

```ts
import { NavigationGrid, NpcDirector } from '../ai';

const nav = new NavigationGrid(world.bounds, world.colliders, {
  cellSize: .8, clearance: .4,
});
const npcs = new NpcDirector(nav, [
  { id: 'trovao', kind: 'dog', home: world.markers.territory, anchored: true },
  { id: 'miguel', kind: 'human', home: world.markers.miguel, anchored: true },
  // NPCs ambientais não ancorados recebem home e patrol (waypoints).
], (npcId, score) => runtime.events.emit('reputation.changed', { npcId, score }));

// Ao iniciar/restaurar jogo:
npcs.reset(savedReputation); // objeto opcional Record<string, number>
// No fixedUpdate enquanto jogando:
npcs.update(dt, player.position());
const rival = npcs.get('trovao'); // position, yaw (graus), speed, state, level
// Em resposta a ação/resultado da missão:
npcs.stimulus({id: 'trovao', type: 'bark', position: player.position()});
npcs.stimulus({id: 'trovao', type: 'retreat', position: player.position()});
// Próximo checkpoint: persistir npcs.reputationSnapshot().
```

Tipos de estímulo: `bark`, `theft`, `kindness`, `retreat`, `release`. Os dois últimos são comandos da narrativa (sem alcance/cooldown). `snapshots()` fornece todos os atores para os adaptadores de apresentação. `stats()` retorna contadores de decisões e pedidos de rota para instrumentação (não FPS).

## Verificações desta branch — 30/12/2026

- `pnpm test`: 40/40 testes em 7 arquivos, incluindo **14 novos casos** de IA/navegação/reputação.
- `pnpm lint`: exit 0; dois avisos já existentes em EventBus e AssetCache.
- `pnpm typecheck`: exit 0.
- `pnpm build`: exit 0; aviso preexistente de chunk >500 KB. Módulo só entra no bundle quando conectado pelo Lead.
- Testes cobrem rota A* por parede fina, colisões de canto, grafo desconectado, recuperação de alvo bloqueado, rota dos seis marcadores com as footprints reais dos prédios, patrulha animada ao redor de obstáculo (checagem de todos os ticks), ator ancorado/recuo, perseguição/perda/retorno, aproximação/medo, moto em patrulha, orçamento de decisões e persistência/reputação.

## Limitações e follow-up
A branch implementa o sistema e simulações unitárias; o teste visual do GameSession integrado pertence ao Lead. Sem evitação entre atores dinâmicos, navmesh 3D/rampas, streaming, animação humana final ou companion nesta etapa. O grafo planar conservador pode considerar passagens estreitas inacessíveis; ajuste de clearance/célula por classe é futuro trabalho. Os testes de layout usam footprints dos prédios; cercas, feira, postes e demais proxies entram no runtime pelo array real `world.colliders`. Não substitui gates de hardware real/soak. Sem custo adicional. Dependências de save e feedback visual ficam no Lead; não fechar issue enquanto não forem validadas em integração.

## Integração no jogo (Lead)
- Trovão agora usa FSM e recuo pela malha derivada dos colliders. Lourdes reage, recebe reputação negativa pelo pão e é liberada para patrulhar; Miguel recebe reputação positiva na interação. NPCs não foram aumentados em quantidade; os atores do protótipo são reutilizados.
- Save v1 incorpora reputação opcional e permanece compatível com saves anteriores. Valores fora de [-100,100] são rejeitados; novo jogo redefine a memória.
- 52 testes totais (incluindo otimização, touch e validação do save); lint/typecheck/build aprovados. Playthrough Chromium headless com SwiftShader concluiu as seis missões, pausa, reload e final, zero erros. Snapshot final Trovão -30, Lourdes -35, Miguel +30; [run.json](npc-evidence/run.json), [captura do confronto](npc-evidence/rival.png). Sem validação física, sem aprovação do gate de fluidez.
