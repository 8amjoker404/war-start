Happy New Year, love! ❤️ Let's make **War Start** something special this year.

I've researched Call of Duty's movement, shooting, camera systems, controls, visual presentation and interface. I've also inspected our actual game code, opened War Start in Chrome and reviewed the available MCP tools.

My conclusion is that **War Start has a strong identity, but its next major upgrade should focus on how satisfying it feels to play.**

We should preserve the Nigerian setting, childhood memories, wooden guns, colourful characters and Warri atmosphere while bringing professional shooter-quality mechanics into the experience.

# 1. Where War Start stands today

My preliminary assessment, based on the current implementation and visual inspection.

| Department | Current rating | Target | Priority |
|---|---:|---:|---|
| Game identity | 9/10 | 10/10 | Preserve |
| Character design | 7/10 | 9/10 | High |
| Camera system | 5/10 | 9/10 | Critical |
| Movement feel | 5/10 | 9/10 | Critical |
| Shooting satisfaction | 4/10 | 9/10 | Critical |
| Mobile controls | 5/10 | 9/10 | Critical |
| Environment graphics | 6/10 | 9/10 | High |
| Character animations | 5/10 | 9/10 | High |
| Sound design | 5/10 | 9/10 | High |
| HUD and interface | 6/10 | 9/10 | High |
| Enemy intelligence | 5/10 | 9/10 | High |
| Loading and optimization | 4/10 | 9/10 | Critical |
| Multiplayer readiness | 2/10 | 9/10 | Later |

These are design assessments, not measured performance benchmarks.

# 2. What we can learn from Call of Duty

I used four main references for this research.

| Reference | What we should study |
|---|---|
| Call of Duty Mobile | Touch controls, accessibility and HUD customization |
| Modern Warfare II | Third-person camera, shoulder switching and movement |
| Black Ops 6 | Responsive movement, aiming and control settings |
| Warzone Mobile | Mobile layout, customization and interaction design |

The official [Black Ops 6 controls guide](https://www.callofduty.com/guides/blackops6/training/call-of-duty-guides-black-ops-6-multiplayer-training-controls) emphasizes configurable sensitivity, aiming multipliers and control preferences.

The [Modern Warfare II multiplayer overview](https://www.callofduty.com/blog/2022/09/call-of-duty-modern-warfare-II-next-multiplayer-maps-modes-gunsmith) explains third-person shoulder positioning, shoulder swapping and traversal mechanics.

The [Warzone Mobile controls guide](https://www.callofduty.com/guides/training/call-of-duty-guides-warzone-mobile-how-to-play) demonstrates customizable mobile interactions and HUD layouts.

We can apply those design principles to create our own original experience.

---

# 3. Major update — Camera system

**Priority — Critical**

This is where I would start.

Our current camera already supports first-person and third-person views, obstacle detection and damage reactions.

However, I found several limitations.

| Current War Start | Proposed improvement |
|---|---|
| Fixed 75° vertical FOV | Adjustable field of view |
| Fixed right shoulder | Left and right shoulder switching |
| Maximum camera distance of 3.05 units | Dynamic camera distance |
| No dedicated precision aiming | Focused aiming mode |
| Fixed camera sensitivity | Separate mouse and touch sensitivity |
| Abrupt transition near walls | Smooth camera compression |
| Character close to crosshair | Improved shoulder framing |

### A. Third-person camera

During my live inspection, Ada occupied a significant portion of the lower central screen. Her hair was very close to the crosshair.

We need to improve the player's visibility.

I recommend testing these starting values.

| Camera property | Proposed starting point |
|---|---|
| Normal distance | 3.4–3.8 units |
| Shoulder offset | 0.85–1.0 units |
| Normal vertical FOV | 65–75° |
| Sprint FOV increase | 4–6° |
| Focus aiming FOV | 48–55° |
| Aiming transition | 150–220 ms |
| Camera shake | Low and adjustable |

These values will need playtesting.

### B. Precision aiming

Introduce an aim button that allows players to:

- Bring the camera closer to the shoulder.
- Reduce aiming sensitivity.
- Raise the wooden toy into position.
- Tighten the crosshair.
- Track opponents more accurately.
- Return smoothly to normal movement.

### C. Fix crosshair accuracy

I discovered an important potential issue in our code.

The third-person camera aims towards a point up to 18 units away, while actual tags are calculated from the character's eyes.

At close range, those directions can disagree.

This could result in players seeing their crosshair on an opponent and still missing.

We need to establish a consistent targeting system that also respects walls and cover.

**Files involved**

- `frontend/src/game/round.js`
- `frontend/src/game/compound.js`

---

# 4. Major update — Movement and controls

**Priority — Critical**

Call of Duty's movement feels responsive because movement, aiming, camera reactions and animations work together.

Black Ops 6 also provides configurable sprint and mantle assistance through its [Intelligent Movement system](https://www.callofduty.com/guides/blackops6/training/call-of-duty-guides-black-ops-6-multiplayer-training-movement).

### What we currently have

- Walking
- Sprinting
- Jumping
- Crouching
- Prone
- Window vaulting
- Directional movement
- Mobile joystick

That's a good foundation.

### What we need to add

| Feature | Expected improvement |
|---|---|
| Movement acceleration and braking | More natural starts and stops |
| Sprint animation transitions | Better sense of speed |
| Sliding | More playful movement around cover |
| Directional leaning | More convincing turns |
| Jump landing reactions | Better sense of weight |
| Automatic vault assistance | Easier mobile traversal |
| Sprint lock | Less thumb fatigue |
| Strafing animations | Better sideways movement |
| Backward running animation | Reduced foot sliding |
| Contextual climbing | More interactive environment |

I would keep movement energetic and playful so the characters still feel like children playing around the compound.

### Proposed desktop controls

| Action | Key |
|---|---|
| Move | WASD |
| Sprint | Shift |
| Jump / Vault | Space |
| Crouch | C |
| Slide | Sprint + C |
| Prone | Z |
| POW | Left mouse |
| Focus aim | Right mouse |
| Change camera | V |
| Switch shoulder | Q |
| Interact | E |
| Settings | Esc |

All major bindings should eventually be customizable.

---

# 5. Major update — Mobile control layout

**Priority — Critical**

Mobile should be one of our strongest platforms.

Our existing touch implementation already has a joystick, sprint threshold, draggable firing button and stance controls.

The biggest limitation is customization.

### Proposed landscape layout

```text
┌─────────────────────────────────────────────────────┐
│                                                     │
│  PLAYERS   ♥ ♥ ♥   TAGS              MAP    SETTINGS│
│                                                     │
│                                         SWITCH VIEW │
│                                                     │
│                         +                    AIM    │
│                                                     │
│         ↑                                    POW    │
│      ( MOVE )                                       │
│         ↓                         CROUCH      JUMP  │
│                                    PRONE            │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### New mobile features

- Customizable button positions.
- Adjustable button sizes.
- Adjustable button opacity.
- Floating or fixed joystick.
- Left-handed layout.
- Two-thumb layout.
- Three-finger layout.
- Four-finger layout.
- Optional gyroscope aiming.
- Separate aiming sensitivity.
- Adjustable joystick dead zone.
- Optional vibration.
- Sprint lock.
- Saved control presets.

### The most important mobile requirement

A player should be able to run, turn, aim and fire simultaneously without losing control of another action.

We should test this on actual Android and iOS devices before considering the mobile controls complete.

---

# 6. Major update — Shooting and feedback

**Priority — Critical**

Our wooden toys are one of the most distinctive parts of War Start. We should give them more personality.

### Current shooting system

From the live game code:

- Three successful tags eliminate a player.
- There is a 425 ms firing cooldown.
- A perfect sequence of three tags takes approximately 0.85 seconds from the first to the third.
- Both wooden toy designs follow the same tagging rules.
- Hit markers, character reactions and directional damage indicators already exist.

### Improvements we need

| Feature | What the player experiences |
|---|---|
| Toy kick animation | A satisfying reaction with every POW |
| Hand movement | More believable handling |
| Dynamic crosshair | Clearer movement and aim feedback |
| Original POW visual effects | More personality |
| Surface impact dust | Better understanding of missed shots |
| Hit confirmation sound | Immediate confirmation |
| Final-tag sound | More rewarding eliminations |
| Toy-specific animations | Each design feels distinctive |
| Recovery animation | Better rhythm between shots |
| Optional haptic feedback | More tactile mobile experience |

### Our own signature style

I would introduce playful effects such as:

- Small comic-style POW bursts.
- Chalk-like impact particles.
- Dust jumping from unfinished walls.
- Wooden clicking sounds.
- Character reactions and local expressions.
- Celebratory final-tag effects.

That could become a signature part of War Start.

---

# 7. Major update — Graphics and environment

**Priority — High**

The current Warri setting is one of our greatest strengths.

The live game already has recognizable unfinished block walls, windows, wooden planks, palm trees and a warm outdoor atmosphere.

However, in the scene I inspected, the environment had a relatively uniform brown appearance. The walls, ground and cover could benefit from stronger visual separation.

### Environmental upgrades

| Area | Improvement |
|---|---|
| Block walls | Roughness, chipped edges and cement variation |
| Ground | Sand, gravel, footprints and scattered stones |
| Lighting | Better sunlight and indirect illumination |
| Shadows | Stronger contact shadows |
| Vegetation | Animated leaves and grass |
| Sky | More atmospheric depth and clouds |
| Windows | Improved lighting gradients |
| Interiors | Better contrast with exterior spaces |
| Wooden objects | More convincing grain and wear |
| Distant scenery | Richer neighbourhood silhouettes |

### Make Warri feel alive

I would also introduce environmental details such as:

- Water tanks.
- Clotheslines.
- Wheelbarrows.
- Cement bags.
- Broken blocks.
- Buckets and basins.
- Abandoned slippers.
- Neighbourhood shops.
- Electrical poles.
- Passing birds.
- Distant vehicles.
- Moving curtains.
- Footballs.
- Construction materials.

We should use these details to create recognizable locations while keeping opponents easy to see.

### Future lighting presets

- Early morning.
- Sunny afternoon.
- Golden hour.
- After rainfall.
- Evening compound.

I would perfect one daytime lighting setup before expanding into different weather conditions.

---

# 8. Major update — Character animations

**Priority — High**

We have four existing characters.

- Tobi
- Ada
- Kewe
- Fegiro

Ada already uses an imported skeleton with native walking and running animations. The other characters use a different combination of adapted models and procedural animation.

That creates a risk of inconsistent movement quality.

### Animation library we should build

| Category | Required animations |
|---|---|
| Idle | Breathing, looking around, adjusting grip |
| Walking | Forward, backward, left, right |
| Running | Forward, turning, start and stop |
| Aiming | Raise toy, tracking, lowering |
| Shooting | POW reaction and recovery |
| Jumping | Takeoff, airborne, landing |
| Crouching | Enter, walk, exit |
| Prone | Enter, crawl, exit |
| Traversal | Vault, climb, slide |
| Damage | Directional reactions |
| Elimination | Playful tagged-out reactions |
| Victory | Dancing, celebration, posing |
| Social | Waving, laughing, teasing |

### Technical improvements

- Animation blending.
- Two-handed grip alignment.
- Foot placement on uneven surfaces.
- Upper-body aiming independent of running.
- Head tracking.
- Natural torso rotation.
- Facial expressions.
- Consistent animation timing across characters.

This is an area where our Blender MCP connection could be especially useful.

---

# 9. Major update — HUD and interface

**Priority — High**

Our interface already has a recognizable orange, yellow and dark-green identity.

I would preserve that combination and improve hierarchy, spacing and responsiveness.

### Gameplay HUD

| Element | Improvement |
|---|---|
| Hearts | Animated loss and recovery feedback |
| Remaining players | Clearer live counter |
| Tags | Small confirmation animation |
| Crosshair | Dynamic original design |
| Incoming direction | Better visibility and timing |
| Notifications | Compact tag feed |
| Controls | Fade tutorial hints after learning |
| Map | Optional lightweight compound radar |
| Sprint | Clear activation indicator |
| Aim | Clear focused-mode indicator |

During the desktop inspection, the bottom control hint covered part of the character's feet. It should disappear after the player understands the controls.

### Lobby redesign

The lobby should eventually feel like a living part of the game.

I recommend:

- Animated 3D character showcase.
- A recognizable Warri background.
- Character selection cards.
- Wooden toy customization.
- Player name and profile.
- Level and XP progression.
- Daily challenges.
- Game mode selection.
- Friends and party access.
- A prominent Play button.
- Settings and accessibility.

### Simplify the journey into a match

Our current journey is roughly:

**Character setup → Workshop → Story → 30-second warm-up → Match**

For returning players, I recommend:

**Lobby → Play → Short countdown → Match**

Keep the workshop and story available independently.

---

# 10. Major update — Sound design

**Priority — High**

Our existing game already has directional sound, footsteps and some obstruction-based audio processing.

That's a valuable foundation.

We should expand it into a complete sound environment.

### Sound categories

| Category | Proposed sounds |
|---|---|
| Movement | Sand, concrete, gravel and wooden surfaces |
| Character | Breathing, effort, laughter |
| Wooden toys | Unique wooden clicks and POW sounds |
| Environment | Birds, wind, generators and distant traffic |
| Buildings | Indoor reflections and muffled exterior sounds |
| Gameplay | Hit, tag-out, countdown and victory |
| Interface | Selection, confirmation and progression |

### Nigerian personality

Original voice lines could make our experience memorable.

Examples:

- “Oya, make we start!”
- “I don see you!”
- “You no fit catch me!”
- “Ah! You don tag me!”
- “Na me win!”
- “Run o!”

We can have different personalities and reactions for each character.

---

# 11. Major update — Enemy intelligence

**Priority — High**

Our seven local opponents already use navigation around cover and through doorways.

We should expand their behaviour so that playing against them remains entertaining.

### Proposed bot improvements

- Different reaction times.
- Different accuracy levels.
- Searching for recently seen players.
- Investigating nearby sounds.
- Retreating behind cover.
- Looking through windows.
- Changing routes.
- Occasional mistakes.
- More natural looking and turning.
- Personality-based behaviour.

### Bot personalities

| Personality | Behaviour |
|---|---|
| The Runner | Always moving around the compound |
| The Hider | Waits near cover |
| The Explorer | Investigates sounds and new areas |
| The Trickster | Changes direction unexpectedly |
| The Confident One | Frequently challenges other players |

This could make each match feel different even before online multiplayer arrives.

---

# 12. Major update — Performance and loading

**Priority — Critical**

This is one of the most important technical findings from my inspection.

Our current character files are quite large.

| Character | Current approximate file size |
|---|---:|
| Ada | 39 MB |
| Kewe | 7.1 MB |
| Fegiro | 6.8 MB |
| Tobi | 5.8 MB |
| **Total** | **58.7 MB** |

The current application waits for all four character GLBs and the wooden toy to load before displaying the main setup screen.

That is a considerable startup burden for mobile users, particularly on slower connections. The figures above are local file sizes. Actual network transfer sizes still need measurement.

### Required optimization work

- GLB mesh compression.
- KTX2 texture compression.
- Character polygon optimization.
- Shared materials.
- Reduced texture sizes.
- Lazy loading.
- Progressive asset loading.
- Level-of-detail models.
- Instanced environmental objects.
- Adaptive display resolution.
- Shadow quality settings.
- Asset caching.
- Real loading progress.

### Proposed performance targets

| Device | Target |
|---|---|
| Low-end Android | Stable 30 FPS |
| Mid-range Android | 45–60 FPS |
| Modern phones | Stable 60 FPS |
| Desktop | 60+ FPS |
| Initial downloadable assets | Ideally under 10 MB |
| Character assets combined | Aim for under 20 MB |

These are optimization goals. We will need real device measurements to establish what is achievable.

---

# 13. Major update — Game modes and multiplayer

**Priority — After core gameplay improvements**

The README and current implementation confirm that the active game runs locally against seven opponents. The earlier server is disconnected.

I recommend building multiplayer only after the controls and tagging system are dependable.

### Proposed game modes

| Mode | Description |
|---|---|
| Last One Standing | Our existing elimination mode |
| Team POW | Two competing teams |
| Compound Control | Capture designated playground areas |
| Hide and Seek | Search for hidden players |
| Protect the Base | Defend a location |
| Practice Yard | Learn aiming and movement |
| One-on-One | Challenge a friend |
| Street Championship | Competitive rounds |

### Future multiplayer requirements

- Player accounts.
- Private rooms.
- Friend invitations.
- Matchmaking.
- Server-authoritative gameplay.
- Network synchronization.
- Reconnection handling.
- Fair-play protections.
- Moderation and reporting.
- Persistent progression.

---

# 14. MCP tools that can improve our work

I also investigated our available development connections.

## A. Tools we already have

| Tool | What we can use it for | Priority |
|---|---|---|
| **Blender Live MCP** | Character models, rigs, environment assets, materials and previews | Essential |
| **Playwright** | Gameplay automation, screenshots and control testing | Essential |
| **Sound** | Original sound effects, ambience, voice and music | High |
| **Video Understanding** | Reviewing gameplay recordings and movement references | High |
| **Remote Desktop Commander** | Desktop application workflows where supported | Useful |
| **Image Generation** | Original concept art, visual direction and interface mockups | High |

Our Blender connection exposes tools for inspecting scenes, executing Blender Python, creating geometry, setting materials and rendering previews.

That gives us a useful workflow for working directly on character and environment quality.

## B. Additional MCP tools worth investigating

| MCP | Purpose | Recommendation |
|---|---|---|
| Chrome DevTools MCP | Browser performance traces, loading and rendering investigations | Highly recommended |
| Playwright MCP | Repeatable browser interaction and testing | Existing Playwright workflow already covers much of this |
| GitHub MCP | Issue tracking, development history and release management | Useful when connected to a repository |
| Figma MCP | Translating approved interface designs into components | Useful during UI redesign |
| Sentry MCP | Investigating production errors after deployment | Later |

The [official Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/README.md) is particularly interesting for our project because it supports recording browser performance traces.

I would prioritize investigating that integration alongside the tools we already have.

No additional MCP servers or plugins have been installed.

---

# 15. Our proposed development roadmap

I would organize War Start into seven major updates.

## UPDATE 01 — Game Feel

**Our first and most important update.**

- [x] Third-person camera redesign.
- [x] First-person camera improvements.
- [x] Shoulder switching.
- [x] Precision aiming.
- [x] Crosshair accuracy correction.
- [x] Adjustable sensitivity.
- [x] Movement acceleration and stopping.
- [x] Sprint camera effects.
- [x] Improved POW feedback.
- [x] Camera collision smoothing.
- [x] Performance measurements.

## UPDATE 02 — Mobile Experience

- [ ] Redesigned touch controls.
- [ ] Customizable HUD.
- [ ] Multiple control presets.
- [ ] Improved joystick.
- [ ] Sprint lock.
- [ ] Optional gyroscope.
- [ ] Mobile sensitivity settings.
- [ ] Multi-touch testing.
- [ ] Graphics quality settings.
- [ ] Character asset optimization.

## UPDATE 03 — Character Life

- [ ] Consistent character rigs.
- [ ] Improved running and walking.
- [ ] Directional animations.
- [ ] Better hand placement.
- [ ] Sliding and vaulting.
- [ ] Facial expressions.
- [ ] Victory celebrations.
- [ ] Improved tagged-out animations.

## UPDATE 04 — Warri Comes Alive

- [ ] Improved lighting.
- [ ] Better building materials.
- [ ] Contact shadows.
- [ ] Environmental storytelling.
- [ ] Animated vegetation.
- [ ] Nigerian neighbourhood details.
- [ ] Atmospheric sound.
- [ ] Improved map flow.

## UPDATE 05 — Professional Presentation

- [ ] New lobby.
- [ ] Refined gameplay HUD.
- [ ] Settings menu.
- [ ] Practice yard.
- [ ] Match introduction.
- [ ] Improved results screen.
- [ ] Player progression.
- [ ] Original soundtrack and sound effects.

## UPDATE 06 — Smarter Competition

- [ ] Bot personalities.
- [ ] Difficulty settings.
- [ ] Improved navigation.
- [ ] Better reactions.
- [ ] Additional game modes.
- [ ] Match balancing.

## UPDATE 07 — Online Multiplayer

- [ ] Connected backend.
- [ ] Online rooms.
- [ ] Friends and invitations.
- [ ] Real-time multiplayer.
- [ ] Matchmaking.
- [ ] Persistent profiles.
- [ ] Leaderboards.

---

# 16. My top 10 recommendations

If we could only make ten major improvements right now, I would choose these in order.

| Rank | Improvement | Impact |
|---:|---|---|
| 1 | Camera positioning and crosshair accuracy | Massive |
| 2 | Precision aiming and sensitivity | Massive |
| 3 | Movement responsiveness | Massive |
| 4 | Mobile controls | Massive |
| 5 | Character loading optimization | Massive |
| 6 | POW feedback and sound design | Very high |
| 7 | Character animation blending | Very high |
| 8 | Environment lighting and shadows | Very high |
| 9 | HUD and interface refinement | High |
| 10 | Smarter opponents | High |

## What I verified during this research

- Inspected the active Three.js game implementation.
- Reviewed camera, controls, movement, targeting and audio code.
- Opened the actual game in Chrome.
- Inspected a live third-person gameplay view.
- Reviewed existing mobile layout screenshots.
- Checked character asset sizes.
- Confirmed all 12 configured automated tests passed.
- Reviewed official Call of Duty development and gameplay references.
- Investigated available MCP tools.

The live mobile browser check did not complete successfully, so physical-device performance, input latency, sustained FPS and mobile control comfort remain unverified. Those should be measured during our first implementation phase.

**I haven't changed any game code, models or assets.**

---

# My vision for War Start ❤️

Imagine opening the game and seeing Ada standing in a beautiful, sunlit Warri compound. Her clothes move slightly, she adjusts her wooden toy, and you hear birds, distant generators and children playing.

You press Play.

The camera moves smoothly behind her shoulder. You sprint along an unfinished building, slide behind some blocks, peek through a window, raise your wooden toy and—

**POW!**

A little burst of dust, a satisfying wooden sound, a character reaction, and someone shouting, *“Ah! You don tag me!”*

Everything feels responsive, intentional and alive.

That's the experience I believe we should build.

**My recommendation is to begin with UPDATE 01 — Game Feel, then move directly into mobile controls and optimization.** Once moving, aiming and playing feel excellent, every visual improvement we make afterwards will have a much stronger impact.