# CAR-012 — Faro, interação e inventário contextual

## Sistemas implementados

- **Inventory**: uma entrada por ID estável, estados mutuamente exclusivos `world`, `carried`, `consumed`; um único objeto na boca. Pickup valida disponibilidade, distância e visibilidade quando configurada. Drop valida posição; consume exige objeto consumível; deliver permite entregar um item de missão. Não recria item consumido. Manifesto lógico inclui categorias comida, bola, graveto, lixo e objeto.
- **InteractionSystem**: seleção de objeto elegível mais próximo (desempate estável por ID), verificação de faixa 3D para alvos contextuais, LOS opcional e callback de colisão/bounds para soltar. Independente de HUD e engine.
- **ScentSystem**: faro com janela de 9 segundos por padrão; filtro de tipo (food, known, rival, object, trash); sinais ordenados por intensidade, decaimento por idade e distância, amostragem de trilha em waypoints com intensidade crescente na aproximação do alvo. A rota opcional pode contornar prédios; consultas em cache para o mesmo alvo/posição por até 250 ms. Até 64 amostras por trilha. Clues de missão persistentes, para esperar e voltar sem softlock.
- Eventos tipados `item.picked`, `item.dropped`, `item.consumed` e `scent.detected` do shared EventMap. A detecção é idempotente por fonte até refresh explícito. Roubo gera callback `onTheft(ownerId,itemId,playerPosition)` na primeira retirada de item pertencente a um NPC, preservado no snapshot mesmo após drop/re-pick. O Lead integra o callback com reputação CAR-011.
- Snapshot versionado de inventário, restauração atômica e silenciosa: rejeita entradas duplicadas/desconhecidas/ausentes, mais de um objeto carregado, coordenadas inválidas e posição de mundo insegura quando oferecido predicado. Sem acesso a armazenamento ou mutação de missão no módulo.

## Exemplo de composição

```ts
import { Inventory } from '../gameplay/inventory';
import { InteractionSystem } from '../gameplay/interactions';
import { ScentSystem } from '../gameplay/scent';

const inventory = new Inventory([
  { id:'bread', kind:'food', position:world.markers.bread, range:2.25,
    ownerId:'lourdes', consumable:true },
  { id:'ball', kind:'ball', position:world.markers.scent, range:2.2 },
], runtime.events, (ownerId,itemId,playerPosition) => {
  npcs.stimulus({id:ownerId,type:'theft',position:playerPosition});
});
const items = new InteractionSystem(inventory, {
  lineOfSight:(from,to)=>nav.canTraverse(from,to),
  canDrop:position=>nav.isWalkable(position),
});
const scent = new ScentSystem([
  {id:'scent',type:'object',position:world.markers.scent,persistent:true,detectRadius:2.2},
],runtime.events,{ duration:9,route:(from,to)=>nav.route(from,to) });

// Tecla E ao lado do pão:
const result = items.pick('bread',player.position());
if (result.ok) {
  // Atualizar visual na boca e avançar ch01.bread pela política do composition root.
}
// Consome comida ou solta objeto:
items.consume();
items.drop([player.position()[0],0,player.position()[2]]);
// Tecla Q:
scent.toggle(['object']);
// Fixed frame durante gameplay:
scent.update(dt);
if (scent.detect(player.position(),'scent')) {
  // Avançar ch01.scent, sem duplicar listener + retorno.
}
const dots=scent.trail(player.position(),'scent',14); // position, intensity, type
// Checkpoint:
const checkpointItems=inventory.snapshot();
inventory.restore(checkpointItems,position=>nav.isWalkable(position));
```

O composition root mapeia estados da entidade visual (world: usar position; carried: seguir a boca; consumed: ocultar) e define comportamento de articulação de E (pick/drop/consume) por contexto. `scent.setEnabled(id,false)` oculta pista de um item retirado; `moveSource` atualiza a posição, `refresh` reintroduz propositalmente e permite nova detecção; `reset` restaura catálogo inicial. `canDetect` opcional impede detecção por parede, quando necessário. Navegação sem rota não desenha atalhos falsos; detecção próxima é independente da disponibilidade de uma trilha.

## Verificação desta branch (30/12/2026)

- `pnpm test`: **53 testes aprovados em 11 arquivos**, dos quais 16 novos (7 inventário/contexto e 9 faro).
- Cobertura: slot único; itens consumidos não reaparecem; soltar em posição válida; proximidade e LOS; roubos sem dupla consequência; restauração atômica; catálogo inválido; janela de faro/filtros/distância/decaimento/pistas persistentes; detecção idempotente; amostragem via waypoints; cache; rotas próximas e bloqueadas.
- `pnpm lint`: exit 0 (dois avisos preexistentes em core/engine).
- `pnpm typecheck`: exit 0.
- `pnpm build`: exit 0 (aviso de chunk grande preexistente; o módulo entra no bundle quando conectado).
- Sem dependências, assets externos ou custos novos.

## Limitações e integração
A branch usa simulação/testes unitários sem editar GameSession. Exibição/sons/regras temporizadas de consumo/entrega, conexão com os controles e save legado, roteiro e reputação efetiva requerem integração do Lead. Graveto/lixo são tipos funcionais do catálogo; colocação de modelos no mundo depende do design visual. A linha de visão e a validade do drop vêm de portas configuráveis, não de raycasts próprios. Pistas persistentes reforçam a disponibilidade narrativa; não se simulam vento, chuva ou dinâmica física de odores ainda. Não declarar aceite visual, retenção ou performance em browser até testes integrados.

## Integração no jogo (Lead)
Pão, bola, graveto e embalagem existentes como entidades 3D únicas. Pegar prende ao anchor de boca (jaw GLB ou fallback); E consome pão ou solta outros objetos; pão também é consumido após cinco segundos. Bola é encontrada com Q e carregada para Miguel, entregue ao finalizar encontro; se for solta, o objetivo retorna à posição da bola. Faro apresenta pontos de intensidade seguindo a rota navegável, não uma linha através dos prédios. HUD indica objeto na boca e dicas contextuais. Save v1 guarda inventário e restaura saves antigos por prefixo das missões; snapshot incompatível volta ao estado narrativo seguro.
Validação: 93 testes, lint/typecheck/build. Playthrough completo de seis missões, pausa e reload, zero erros; save final marcou pão/bola consumidos/entregues, objetos opcionais no mundo, sem duplicação. [JSON](item-evidence/run.json), [bola na boca](item-evidence/06-scent.png). Inspeção visual motivou redução do tamanho dos objetos carregados; regressão direcionada depois da correção confirmou pegar/consumir pão com E e atualizar HUD sem erro ([captura](item-evidence/bread-final.png)). Os quatro itens estão no protótipo; refinamento de arte, outras regiões e interações de campanha ainda pendentes.
