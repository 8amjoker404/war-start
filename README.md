# War Start

A Three.js playground game set in a pair of unfinished houses in Warri, Nigeria. The active app runs entirely in the browser with seven local opponents. The earlier server is disconnected.

## Run

From the repository root use Node 22.13 or newer.

```sh
cd frontend
npm ci
npm run dev
```

Open the printed URL. **Start** uses your saved player and toy. **Loadout** opens the **Character** and **Toy guns** tabs. Select an outfit, rotate the model, preview animations or download the selected rig as a **GLB**. Choose Twin Stick, Triple Stick or Shakabulaa and a binding color. All three designs have the same tagging rules. **Done** returns home. The browser remembers your selections. Each round has a 30-second playable warm-up. At zero everyone moves to a separate spawn. Three tags put you out. The last player standing wins.

## Character workshop

Open [Tobi](frontend/public/characters/Tobi.glb), [Ada](frontend/public/characters/Ada.glb), [Kewe](frontend/public/characters/Kewe.glb), [Fegiro](frontend/public/characters/Fegiro.glb) or [Emmy](frontend/public/characters/Emmy.glb) in Blender through **File → Import → glTF 2.0**. Select the armature and use the Action Editor to switch clips. Compare silhouettes and gestures against the [pose sheet](ui/charater-sheet.jpeg) and [male](ui/home/male.jpeg) and [female](ui/home/femaie.jpeg) setup references.

![Tobi and Ada](characters.png)

![Kewe and Fegiro](kewe-fegiro.png)

Ada uses the complete textured model and skeleton from `ui/glbs/ada_v2_rigged.glb`, served as `frontend/public/characters/Ada.glb`. Her supplied Walking and Running clips drive forward locomotion, while the gameplay rig controls aiming, other stances, jumps and elimination. Emmy uses the same animation system with his own rig and locomotion clips from `ui/new-charahers/emmy.glb`. Both keep their original outfits. Shakabulaa uses `ui/new-charahers/shakabula.glb` with optional colored wraps. The other three characters use adapted heads and baked colors from the supplied cartoon models in `ui/glbs`, with procedural bodies and morph targets for blinking and mouth movement. All five are available in the wardrobe and as bots.

| Source | What to change |
| --- | --- |
| [portraits.mjs](frontend/scripts/portraits.mjs) | Adapt the four cartoon models and bake face details |
| [characters.js](frontend/src/game/characters.js) | Load player portraits and the supplied wooden toy |
| [Workshop.jsx](frontend/src/components/Workshop.jsx) | Toy selection room, lighting and rotation |
| [toys.js](frontend/src/game/toys.js) | Imported wooden toy, grip alignment and bindings |
| [models.js](frontend/src/game/models.js) | Face, hair, garments, joint placement and wooden toy |
| [rig.js](frontend/src/game/rig.js) | Bone binding, walking and running, hand placement, animation previews |
| [rigged-avatar.js](frontend/src/game/rigged-avatar.js) | Ada and Emmy’s imported skeletons, native locomotion clips and gameplay pose mapping |
| [capture.json](frontend/src/game/capture.json) | Existing walk, run and jump samples |
| [Preview.jsx](frontend/src/components/Preview.jsx) | Platform, character lighting and rotation |
| [export.js](frontend/src/game/export.js) | Sampling the ten actions into glTF animation tracks |
| [simulation.js](frontend/src/game/simulation.js) | Bot decisions, movement and tagging |
| [site.js](frontend/src/game/site.js) and [surroundings.js](frontend/src/game/surroundings.js) | Materials, buildings, plants and skyline |

To rebuild the character GLBs and copy the wooden toy from `ui/glbs`, run `node scripts/export-characters.mjs` in `frontend`. This copies the supplied Emmy, Shakabulaa and Ada GLBs directly and rebuilds the other three characters. Generated clips last two seconds at 24 samples per second. Walk and run are in place. Gameplay drives travel separately.

## Play

| Action | Desktop |
| --- | --- |
| Move and sprint | WASD or arrows, hold Shift |
| Aim and tag | Click to capture the pointer, move the mouse and click or hold to call “pow” |
| Crouch or lie down | C or Z, press again to stand |
| Jump or vault | Space while standing, facing a nearby opening to vault |
| Change camera | V |
| Focus aim | Hold right mouse after capturing the pointer |
| Switch shoulder | Q in third person |
| Release pointer | Escape |

On touch, use landscape, drag the left stick further to run, swipe to look, and use the right-side buttons. Tap the crosshair to toggle focus and L/R to switch shoulders. Drag POW to look while firing. The match continues while the menu is open.

Open How to play or the match menu to adjust mouse speed, touch speed, focused aim speed and vertical field of view. Show performance displays rolling frame rate, mean frame time and draw calls. Settings are saved locally.

Phones and tablets show a rotate screen in portrait, including while assets load. Rotating back to portrait pauses the local match and story without resetting progress. Supported browsers can enter fullscreen and request a landscape lock with **Go landscape** or **Play now**; other browsers keep the physical-rotation prompt. The installed web app also requests landscape orientation.

## Branding and sharing

Home shows a WebP preview while the selected character loads, then plays the idle pose. Drag to rotate. Reduced motion keeps the still preview. To regenerate them with Vite running, run `node scripts/lineup.mjs` from `frontend`. Set `VITE_URL` if the server is on a different port. Link previews use `frontend/public/social-banner.png` (1200 × 630). To regenerate both banners and all icon sizes from the game characters, run `node scripts/branding.mjs` in `frontend` with Chrome installed.

For a custom domain, set `VITE_SITE_URL` to the production HTTPS origin before building. Vercel supplies `VERCEL_PROJECT_PRODUCTION_URL` automatically when system variables are exposed. The build uses this origin for canonical and social URLs, structured data and the sitemap. Without a configured host, links are root-relative and the build omits the sitemap.
