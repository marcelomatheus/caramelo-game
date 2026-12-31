# Mission data (CAR-015)

`campaign.json` is the authored catalog; v1 includes 18 canonical mission IDs. Runtime parsing checks JSON shape, required strings, ordered prerequisites, unique IDs/checkpoints and first-goal consistency. `../schemas/mission-campaign.schema.json` is the schema for data authoring. The full catalog represents planned content: later regions, cinematics and companion adapters have not been implemented by CAR-015. Use `verticalSliceMissions` at bootstrap until they exist.

```ts
const engine = new MissionEngine(verticalSliceMissions, savedCompletedIds);
const current = engine.current; // id, title, description, markerId, action
const off = engine.onChange((snapshot, currentMission) => updateUI(snapshot, currentMission));
engine.dispatch({ type: current!.action, target: current!.markerId }); // ONLY after gameplay confirms goal
const save = engine.snapshot(); // version, completedMissions, checkpointId
engine.restore(save); // false on invalid/incompatible checkpoint; no mutation
off();
```

Bridge targets are marker IDs, not raw keyboard input. Root owns the adapters that qualify events against world state: wake region/marker, chase success, actual bread pickup, retreat, scent discovery, Miguel interaction. For bread, full spec needs departure with bread held in addition to pickup. The slice bridge currently uses one `item.picked/bread` objective, to be emitted after its escape sequence is qualified by gameplay (if the slice only implements pickup, label as prototype and retain CAR-019 validation). For chase and territory, dispatch success only, never retries; engine rejects explicit failed/retry outcomes. Cinematic completion/skip may gate the final encounter in composition root, even if that bridge uses interaction.completed. Do not count pressing F/Q/E at a distant marker as completed.

MissionEngine can handle sequential goals. Intermediate goal progress is intentionally not a persisted checkpoint; reload and retry restart the active mission from objective 0. Restore accepts only a known completed prefix and matching checkpoint, preventing corrupted/forward unlock. `reset(initialCompleted)` is tolerant of stale or unordered IDs, admitting only their valid prefix. World recovery of item/actor/spawn state and save serialization is an integration responsibility, not a mission engine side effect.
