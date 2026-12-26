# War Start

A Three.js playground game set in a pair of unfinished houses in Warri, Nigeria. The active app runs entirely in the browser with seven local opponents. The earlier server is disconnected.

## Run

From the repository root use Node 22.13 or newer.

```sh
cd frontend
npm ci
npm run dev
```

Open the printed URL. Choose your look, drag to rotate the model and choose an animation from the dropdown. **GLB** downloads the selected outfit with its rig and animations. **Workshop** opens the 3D workbench. Choose Twin Stick or the supplied Triple Stick, drag to rotate, and pick your binding color. Both designs have the same tagging rules. The browser remembers your choices. **Play now** starts a 30-second playable warm-up. At zero everyone moves to a separate spawn. Three tags put you out. The last player standing wins.

## Character workshop

Open [Tobi](frontend/public/characters/Tobi.glb), [Ada](frontend/public/characters/Ada.glb), [Kewe](frontend/public/characters/Kewe.glb) or [Fegiro](frontend/public/characters/Fegiro.glb) in Blender through **File → Import → glTF 2.0**. Select the armature and use the Action Editor to switch clips. Compare silhouettes and gestures against the [pose sheet](ui/charater-sheet.jpeg) and [male](ui/home/male.jpeg) and [female](ui/home/femaie.jpeg) setup references.

![Tobi and Ada](characters.png)

![Kewe and Fegiro](kewe-fegiro.png)

The default characters use the head geometry and baked colors from the four supplied cartoon models in `ui/glbs`. The source meshes have static poses. The game attaches their adapted faces to its animated skeletons and uses morph targets for blinking and mouth movement. Tobi wears a number 11 shirt, and Ada has twin puffs. Kewe wears a green cap and denim overalls. Fegiro wears a purple hoodie and long braids. All four are available in the wardrobe and as bots. Each side of Ada’s patterned shorts is bound to the corresponding thigh so the fabric moves with her stride.

| Source | What to change |
| --- | --- |
| [portraits.mjs](frontend/scripts/portraits.mjs) | Adapt the four cartoon models and bake face details |
| [characters.js](frontend/src/game/characters.js) | Load player portraits and the supplied wooden toy |
| [Workshop.jsx](frontend/src/components/Workshop.jsx) | Toy selection room, lighting and rotation |
| [toys.js](frontend/src/game/toys.js) | Imported wooden toy, grip alignment and bindings |
| [models.js](frontend/src/game/models.js) | Face, hair, garments, joint placement and wooden toy |
| [rig.js](frontend/src/game/rig.js) | Bone binding, walking and running, hand placement, animation previews |
| [capture.json](frontend/src/game/capture.json) | Existing walk, run and jump samples |
| [Preview.jsx](frontend/src/components/Preview.jsx) | Platform, character lighting and rotation |
| [export.js](frontend/src/game/export.js) | Sampling the ten actions into glTF animation tracks |
| [simulation.js](frontend/src/game/simulation.js) | Bot decisions, movement and tagging |
| [site.js](frontend/src/game/site.js) and [surroundings.js](frontend/src/game/surroundings.js) | Materials, buildings, plants and skyline |

To rebuild the four character GLBs and copy the wooden toy from `ui/glbs`, run `node scripts/export-characters.mjs` in `frontend`. Each clip lasts two seconds at 24 samples per second. Walk and run are in place. Gameplay drives travel separately.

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

## Branding and sharing

The loading screen uses `frontend/public/banner.png` (1500 × 500). Link previews use `frontend/public/social-banner.png` (1200 × 630). To regenerate both banners and all icon sizes from the game characters, run `node scripts/branding.mjs` in `frontend` with Chrome installed.

For a custom domain, set `VITE_SITE_URL` to the production HTTPS origin before building. Vercel supplies `VERCEL_PROJECT_PRODUCTION_URL` automatically when system variables are exposed. The build uses this origin for canonical and social URLs, structured data and the sitemap. Without a configured host, links are root-relative and the build omits the sitemap.
