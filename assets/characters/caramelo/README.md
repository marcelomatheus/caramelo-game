# Caramelo rig — CAR-009 prototype

Original procedural quadruped based on the art bible. No external/purchased inputs. One skinned mesh, three materials, 25 native bones, ground at y=0, +Z forward (Blender -Y forward -> glTF +Z). In-place animation clips: idle, walk, trot, run, bark, sniff, carry, jump, land and react. No external texture/decoder required.

Generate the original GLB from script, then optimize without extra decoder extensions (CAR-007):

```sh
blender -b -t 4 --python tools/blender/rig/caramelo.py
node packages/asset-pipeline/cli.mjs inspect assets/characters/caramelo/caramelo-rig.raw.glb
node packages/asset-pipeline/cli.mjs optimize assets/characters/caramelo/caramelo-rig.raw.glb assets/characters/caramelo/caramelo-rig.optimized.glb
mv assets/characters/caramelo/caramelo-rig.optimized.glb assets/characters/caramelo/caramelo-rig.glb
node packages/asset-pipeline/cli.mjs validate assets/manifests/characters/caramelo-rig.json
```

Regenerating can change binary hash due to tool versions and serialization; update manifest only after fresh inspection/review. Blender 4.3.2 emits an informational error about optional Draco library not installed, but export succeeds as **uncompressed base glTF**. Source of truth is the script; raw GLB is regenerable and must stay out of runtime. CAR-007 default optimizer measured 596,088 B → 460,900 B (-22.7%) preserving 9,236 triangles, three materials, one skin and ten clips. No Meshopt or KTX2 extension is required.

## Limits and gate
This is a **prototype native rig** to prove GLB skin/animation and review the design. Mesh pieces intentionally overlap with blended torso weights and mostly individual limb weights; it does not have production-quality continuous anatomy/weight paint, foot-lock/IK or final animation review. Sit and lie are absent. LODs and facial morph targets are pending. No scarf variant is included (ch01 original). Runtime integration is not done here and Lead's existing procedural character remains unchanged. Final review, optimization and approvals still open.
