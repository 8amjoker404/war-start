# War Start

A Three.js playground game set in a pair of unfinished houses in Warri, Nigeria. The active app runs entirely in the browser with seven local opponents. The earlier server is disconnected.

## Run

From the repository root use Node 22.13 or newer.

```sh
cd frontend
npm ci
npm run dev
```

Open the printed URL. Choose your look, drag to rotate the model and choose an animation from the dropdown. **GLB** downloads the selected outfit with its rig and animations. **Continue** starts a 30-second playable warm-up. At zero everyone moves to a separate spawn. Three tags put you out. The last player standing wins.

## Character workshop

Open [Tobi](frontend/public/characters/Tobi.glb) or [Ada](frontend/public/characters/Ada.glb) in Blender through **File → Import → glTF 2.0**. Select the armature and use the Action Editor to switch clips. Compare silhouettes and gestures against the [pose sheet](ui/charater-sheet.jpeg) and [male](ui/home/male.jpeg) and [female](ui/home/femaie.jpeg) setup references.

The game constructs its characters from code. The GLBs are editable snapshots. Changes made in Blender will stay in the edited file until a model loader is added. Keep edited copies elsewhere because the export script overwrites both defaults.

| Source | What to change |
| --- | --- |
| [models.js](frontend/src/game/models.js) | Face, hair, garments, joint placement and wooden toy |
| [rig.js](frontend/src/game/rig.js) | Bone binding, walking and running, hand placement, animation previews |
| [capture.json](frontend/src/game/capture.json) | Existing walk, run and jump samples |
| [Preview.jsx](frontend/src/components/Preview.jsx) | Platform, character lighting and rotation |
| [export.js](frontend/src/game/export.js) | Sampling the ten actions into glTF animation tracks |
| [simulation.js](frontend/src/game/simulation.js) | Bot decisions, movement and tagging |
| [site.js](frontend/src/game/site.js) and [surroundings.js](frontend/src/game/surroundings.js) | Materials, buildings, plants and skyline |

To regenerate the defaults after changing the source, run `node scripts/export-characters.mjs` in `frontend`. Each clip lasts two seconds at 24 samples per second. Walk and run are in place. Gameplay drives travel separately.

## Play

| Action | Desktop |
| --- | --- |
| Move and sprint | WASD or arrows, hold Shift |
| Aim and tag | Click to capture the pointer, move the mouse and click or hold to call “pow” |
| Crouch or lie down | C or Z, press again to stand |
| Jump or vault | Space while standing, facing a nearby opening to vault |
| Change camera | V |
| Release pointer | Escape |

On touch, use landscape, drag the left stick further to run, swipe to look, and use the right-side buttons. The match continues while the menu is open.
