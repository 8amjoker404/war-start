# War Start

A React and Three.js playground battle royale set in two unfinished houses in Lagos.

## Run locally

Use Node 22.13 or later. From the repository root, run

```sh
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. For friends on the same trusted Wi-Fi, run `npm run dev -- --host 0.0.0.0` and share the printed Network URL. Everyone should press **Play Now** within the same 30 seconds. Each room holds eight people, with bots taking vacant seats at the start. Additional arrivals join a new countdown.

Both Vite development and preview servers attach the Node match server from `backend/server.js` at `/round`. Static hosting alone cannot run matches. Rooms are in memory and disappear when the server stops. The game has no public matchmaking service, accounts or private room codes.

## Play

You can explore the compound during the 30-second countdown. At zero everyone moves to a separate spawn and tagging begins. Stand near a window and face it to vault. Block stacks, sand and walls stop tags. Three hits tag you out. The last player standing wins.

| Action | Desktop |
| --- | --- |
| Move and sprint | WASD or arrows, hold Shift |
| Aim and tag | Click to capture the pointer, move the mouse and click or hold to call “pow” |
| Crouch or lie down | C or Z, press again to stand |
| Jump or vault | Space while standing |
| Change camera | V |
| Release pointer | Escape |

On a touch screen use landscape, drag the left stick further to run, swipe to look, and use the right-side buttons. The match continues while the menu is open.

## Checks

From `frontend`, run `npm test`, `npm run lint`, then `npm run build`. Use `npm run preview` to play the built version. The compound tests use real WebSocket clients and a shortened test countdown. Older island-specific scripts target the previous game.

## Art and implementation

The four selectable portraits are copied from the supplied `ui` images. The widescreen lobby illustration is generated from the supplied boy and girl references. The 3D cast and toys are built in `frontend/src/game/models.js` using the existing rig and motion captures. The sound layers a vocal pop with a pitch-varied spoken “pow”.

The [character controller tutorial](https://www.youtube.com/watch?v=EkPfhzIbp2g) informed movement states. [Arena Server](https://github.com/cakowebber/arena-server) illustrates server-controlled simulation. [Structville’s discussion of chained lintels](https://structville.com/2020/04/chained-lintels-in-a-building-what-are-the-implications.html) informed the concrete bands around openings.
