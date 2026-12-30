# Architecture — web-first, modular, contract-first
## Decisão de stack (hipótese, CAR-001)
PlayCanvas 2.25.0, TypeScript 7.1.2, React 19.3.1, Vite 8.4.6, Node 26 LTS, Blender 5.3, Ammo.js compatível, glTF Transform 4.5.1 no repositório consultado, Recast Navigation JS 0.44 no changelog. Versões consultadas em 30/12/2026; não instalar cegamente: confirmar release estável, peer deps e lockfile no bootstrap. Alternativa comparada Three.js r188/R3F 9.8.2. Engine decision ADR após benchmark; nenhuma destas versões foi instalada/testada nesta etapa.
Links: [PlayCanvas](https://github.com/playcanvas/engine/releases/latest), [Three](https://github.com/mrdoob/three.js/releases/latest), [Vite](https://github.com/vitejs/vite/releases/latest), [Blender](https://www.blender.org/download/), [glTF Transform](https://gltf-transform.dev/), [PlayCanvas performance](https://developer.playcanvas.com/user-manual/optimization/).

## Distribuição
```text
apps/game/src/{core,engine,input,camera,animation,gameplay,ai,world,narrative,
               cinematics,audio,persistence,settings,ui,integration}
packages/{shared,asset-pipeline}
content/{schemas,chapters,regions,missions,cinematics}
assets/{characters,world,audio,manifests,reference}
tools/{blender,validation}
tests/{e2e,perf}
benchmarks/ docs/{adr,art,story,qa,release}
```
Single web app, build estático. Engine imperative controla canvas, simulation/render; React DOM controla UI, sem re-render por tick. Shared contracts sem import de PlayCanvas/React. Eventos typed; adapters implementam port; data-driven content não contém funções executáveis. Dependências core/shared → módulos → composition root (não importar UI/engine inversamente). Registro de módulos fica com Lead.

## Contratos mínimos a estabilizar em CAR-005
Nomes abaixo são interfaces propostas, não código implementado. Alterações via ADR/Lead antes de consumo.
```ts
type Id = string;
type Vec3 = readonly [number, number, number];
type Quality = 'low' | 'medium' | 'high';
type InputFrame = { moveX: number; moveY: number; lookX: number; lookY: number;
  sprint: boolean; jump: boolean; bark: boolean; sniff: boolean; interact: boolean; sneak: boolean };
interface GameSystem { init(): Promise<void> | void; fixedUpdate?(dt: number): void;
  renderUpdate?(dt: number, alpha: number): void; dispose(): void; }
interface PlayerPort { position(): Vec3; isGrounded(): boolean; setEnabled(value: boolean): void;
  respawn(spawnId: Id): void; }
interface NavigationPort { route(from: Vec3, to: Vec3): Vec3[] | null; }
interface AssetPort { acquire(id: Id, signal?: AbortSignal): Promise<unknown>; release(id: Id): void; }
interface CameraPort { target(entity: Id): void; setMode(mode: 'follow'|'cinematic'): void; }
interface EventMap {
 'player.action': { action: 'bark'|'sniff'|'jump'|'interact'; };
 'item.picked': { itemId: Id }; 'item.dropped': { itemId: Id }; 'item.consumed': { itemId: Id };
 'chase.finished': { targetId: Id; outcome: 'success'|'retry' };
 'territory.resolved': { npcId: Id; outcome: 'retreat'|'retry' };
 'reputation.changed': { npcId: Id; score: number };
 'scent.detected': { scentId: Id }; 'region.entered': { regionId: Id };
 'mission.updated': { missionId: Id; state: 'active'|'completed'|'failed' };
 'checkpoint.reached': { checkpointId: Id }; 'cinematic.finished': { id: Id; skipped: boolean };
}
interface EventBus { emit<K extends keyof EventMap>(type: K, payload: EventMap[K]): void;
 on<K extends keyof EventMap>(type: K, handler: (event: EventMap[K])=>void): () => void; }
interface SaveData { version: number; chapterId: Id; checkpointId: Id;
 completedMissions: Id[]; reputation: Record<Id,number>; flags: Record<Id,boolean>; }
```
Regras: IDs determinísticos e estáveis; coordenadas em metros, convenção de eixos engine registrada. Delta segundos; simulação fixed 60Hz como ponto de partida, clamp + limite de substeps, interpolation; sem criação excessiva por frame. Input snapshot; pause no nível do clock. Movement in-place; root motion cinematográfico apenas isolado. Física: collision proxies, controller kinematic com sweep/ground/ramp, dinâmica somente props. Camera spring arm com raycast/sweep. Framerate não determina velocidade. Estados, navmesh e missão não referenciam DOM.

## Contratos data-driven
- Region: id, assetIds, bounds, spawnPoints, exits/target, collisionAsset, navmeshAsset, chunkRefs, variant (dry/wet/night). Stable IDs com namespace; preload vizinhança e unload/ref-count com cancelamento.
- AssetManifest: ID, source/license/hash, format URLs de build, vertices/triangles/textures/materials, rig/clip names, LOD, status; fonte raw fora do bundle.
- Mission: id, chapterId, prerequisites, objectives [{ event, match, count }], onStart/onComplete allowlisted actions, failure/retry, checkpointId. Validator checa referências e ciclos. OnComplete idempotente.
- Cinematic: id, duration, tracks [{ kind, target, keyframes }], dialogue/audio IDs, skip policy e end events. Restaurar câmera/input/clock mesmo após erro.
- Save: version/schema validation, somente dados serializáveis; migração e fallback, snapshot apenas checkpoints e settings separados. Persistence implementa porta; missão pede save, não acessa localStorage diretamente.
- Reputação: score inteiro clamp [-100,100] e faixas determinísticas; persistir por NPC. Sem modelo generativo em runtime.
- Audio: IDs declarados, grupos (music/sfx/ambient/voice), one-shot/loop, spatial source, preload previsto e desbloqueio por gesture. 
- HUD: subscribe a mudanças discretas (eventos), selector/throttle para indicadores contínuos; evitar React a 60Hz.

## Qualidade e performance
Perfis: low = resolução adaptativa, sombras simples, sem DOF/bloom caro; medium/high escalonam sombras e pós-processamento. WebGPU quando compatível, fallback WebGL2 verificado. Criar adapters e testes de capability. Instancing, frustum culling, materiais compartilhados, LOD/chunks, pooling, reduzir atualizações NPC distantes. Preferir Meshopt; testar decode e fallback. Não misturar batching com lightmaps incompatíveis; comparar métodos. Áudio e texturas sob demanda. 
Testes: unitários para FSM, save, scent, missão; integração scene lifecycle, import, colisão, input, events e cinematics; E2E Playwright smoke em browsers disponíveis; medição frame P50/P95, transfer cache fria, heap quando API permite, draw calls e soak. Sem ocultar falhas de ambiente.
