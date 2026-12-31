# Cinematic content — vertical slice

The catalog contains original opening and encounter cinematics from CAR-004's shot list. World transform keyframes are authored relative to an origin/anchor, with Y-up and +Z forward. Catalog entries are validated when loaded. Later chapter tracks and actor animation/audio resources remain planned in the storyboard and need matching world anchors.

```ts
const player = new CinematicPlayer({
  setCamera: (position, target) => cameraAdapter.applyCinematic(position, target),
  setCaption: text => hud.showCaption(text),
  setControl: enabled => playerAdapter.setEnabled(enabled), // also set follow mode on true
  onFinished: (id, skipped) => finishStoryScene(id, skipped), // same progression on skip
  onCue: cue => audioAdapter.play(cue), // optional; captions work with no audio
});
player.play(meetMiguel(carameloWorldPosition, miguelAnchorPosition));
player.update(dtSeconds); // render loop, even while input is disabled
player.skip(); // explicit skip; pause with player.paused = true
player.stop(); // abort / dispose without completing story
```

The adapter owns safe camera placement around geometry and restoration of normal follow mode; the player restores input/follow via setControl(true), clears caption and emits finish once. It interpolates positions/targets, not actor animations; clip playback, cue audio provision, collision checking and mission completion on skip/finish must be integrated by the composition root. Cinematic inputs should be verified after scene loading and prior to gameplay trigger. For reduced motion, adapters can choose fixed/cut positions, skip, and keep subtitle text displayed. No purchased/third-party music or spoken audio assets are included.

IDs `cin.opening` (20 s) and `cin.meet` (24 s) are vertical slice targets. Origin/forward are local gameplay data; duration, subtitle lines and shot timings may be tuned during G2. Invalid authored data is rejected before acquiring control.
