# Inside the Cage

> **Developed by [i-bexx](https://github.com/i-bexx)** — Minecraft Bedrock Systems & UI Developer  
> 📧 Discord: i_bexio

**Inside the Cage** is a multiplayer survival game built in Minecraft Bedrock Edition where players find and break 7 cages to free the trapped souls inside — made using only the built-in Script API and JSON UI, with no external mods.

<div align="center">
  <img src="./assets/images/full_hud.png" alt="Full Gameplay HUD" width="850"/>
  <br>
  <i>Custom HUD showing the live 3D player icon, sanity status, camera overlay, stamina bar, and position alert.</i>
</div>

---

## 📊 Project at a Glance

| Metric | Value |
|:---|:---:|
| **Script API Files** | 44 |
| **JSON UI Files** | 43 |
| **Entity Files** | 16 |
| **Item Files** | 24 |
| **Particle Files** | 8 |

`JavaScript (ES6+)` · `Minecraft Script API` · `JSON UI` · `Molang` · `Blockbench`

---

## 🎮 Gameplay Showcase

### 1. Branching NPC Dialogue
An interactive NPC conversation system with player choices, saved memory, and entity animations.
- **Animated Dialogue UI:** Text reveals left-to-right inside a custom dialogue box instead of a plain Bedrock popup.
- **Choices That Matter:** Choosing *"Yes"* heals the injured NPC so he stands up, rewards you with items (`kit` and `discount_ticket`), and makes him remember your choice next time you talk to him.
- **Multiplayer Safe:** Locks the NPC while someone is talking to him so two players can't overlap conversations.

<div align="center">
  <img src="./assets/gifs/ui/random_peep.gif" alt="Interactive NPC Dialogue" width="750"/>
</div>

---

### 2. Handheld Radar Scanner (`Cage Detector`)
A tracking device players use to find the 7 hidden cages across the map, showing live tracking info inside a custom UI panel.
- **Live 3D Math:** Calculates 3D distance, compass direction, height difference, and walking ETA to a hidden cage.
- **Dynamic Signal:** Updates the signal bars based on how close you are.

<div align="center">
  <img src="./assets/gifs/ui/cage_detector.gif" alt="Cage Detector Radar" width="750"/>
</div>

---

### 3. VHS Camera Overlay & Sanity System
Players carry a full-screen camera that reacts when you look at Midnight Prayer.
- **Looking at Midnight Prayer:** Staring directly at Midnight Prayer drains your sanity over time, making the VHS static and screen shake worse.
- **Signal Loss & Game Over:** Freeing 6 souls cuts the camera signal and hides player coordinates, while dropping to zero sanity triggers an animated Game Over screen.

<div align="center">
  <b>Normal Camera View</b><br>
  <img src="./assets/gifs/camera/static_normal.gif" alt="Camera Static Normal" width="750"/>
  <br><br>
  <b>Glitch Camera View</b><br>
  <img src="./assets/gifs/camera/static_glitch.gif" alt="Camera Glitch" width="750"/>
  <br><br>
  <b>Game Over Screen</b><br>
  <img src="./assets/gifs/camera/game_over.gif" alt="Game Over Screen" width="750"/>
</div>

---

### 4. Custom HUD
Every HUD element updates live from server scripts and custom JSON UI.

<table>
  <tr>
    <td align="center"><b>Live 3D Doll & Sanity Feedback</b><br><img src="./assets/gifs/ui/mini_player.gif" alt="Mini Player" width="350"/></td>
    <td align="center"><b>Shop, Vote & Upgrade Menu</b><br><img src="./assets/gifs/ui/main_panel.gif" alt="Main Panel" width="350"/></td>
  </tr>
  <tr>
    <td align="center"><b>Live Compass & Coordinates</b><br><img src="./assets/gifs/ui/compass.gif" alt="Compass" width="350"/></td>
    <td align="center"><b>Position Lost Alert</b><br><img src="./assets/gifs/ui/position_lost.gif" alt="Position Lost" width="350"/></td>
  </tr>
  <tr>
    <td align="center"><b>Stamina Depletion</b><br><img src="./assets/gifs/ui/stamina_bar_deplete.gif" alt="Stamina Deplete" width="350"/></td>
    <td align="center"><b>Stamina Regeneration</b><br><img src="./assets/gifs/ui/stamina_bar_fill.gif" alt="Stamina Fill" width="350"/></td>
  </tr>
  <tr>
    <td align="center"><b>Custom Toast Notification Popup</b><br><img src="./assets/gifs/ui/toast_screen.gif" alt="Custom Toast" width="350"/></td>
    <td align="center"><b>Inventory Slot Hover Animation</b><br><img src="./assets/gifs/ui/inventory_hover.gif" alt="Inventory Item Hover" width="350"/></td>
  </tr>
</table>

---

### 5. First-Person Hand & Item Animations
Custom two-handed first-person animations replacing vanilla's single arm, paired with custom item poses in 1st and 3rd person.
- **Empty-Hand Movement:** Both arms animate dynamically for idle, walking, sprinting, swimming, and attacking.
- **Weapons & Items:** Custom equip, hold, and use animations for some items (`gun`, `knife`) driven by Molang and synced player properties.
- **Dynamic Crosshair & Hitmarker:** Aiming at monsters, players, or mobs changes the custom crosshair color (`red`/`green`/`blue`), and shooting a monster triggers a 24-frame flipbook hitmarker animation.

<div align="center">
  <b>Empty Hands</b><br>
  <img src="./assets/gifs/hands_empty.gif" alt="Empty Hand Animations" width="750"/>
  <br><br>
  <b>Gun & Knife</b><br>
  <img src="./assets/gifs/hands_items.gif" alt="Gun and Knife Animations" width="750"/>
</div>

---

## 🛠️ Technical Architecture & Systems Deep Dive

### 1. Custom UI Using Server Forms, Titles & JSON UI
- **Rendering Button Text as Dialogue:** Repurposed `form_buttons` so `conversation_text_panel` renders only `#form_button_text` as plain dialogue labels instead of clickable buttons (filtering out `Next`/`Ok` and using `collection_index: 2` for question text), while `collection_index: 0` and `1` render as actual choice buttons.
- **Switching Panels with Bindings:** Used `#form_text` view bindings to toggle the right panel for each stage (`conversation_start`, `question_part`, `farewell_part`).
- **Animations & Controller Support:** Added slide and fade animations ([`random_peep_anims.json`](./resource_pack/ui/server_form_panels/action_form/random_peep/random_peep_anims.json)) and set `$default_focus_precedence` so gamepad navigation works smoothly.
- **Custom Toast Popups:** Repurposed vanilla recipe toast notifications using `resolve_sibling_scope` to trigger custom alerts (like *"Coin Bag is Full"*).
- **Slot Hover Animations:** Replaced vanilla `common.container_slot_button_prototype` ([`ui_common.json`](./resource_pack/ui/ui_common.json)) with `gray_slot_button` so each hovered item scales up smoothly.
- **Multiple HUD Elements via One Title/Subtitle:** Packs crosshair/hitmarker, compass, stamina, and curtain states into `#hud_subtitle_text_string` ([`fastUiTick.js`](./behavior_pack/scripts/UI/fastUiTick.js)) and sanity/notifications into `#hud_title_text_string` ([`slowUiTick.js`](./behavior_pack/scripts/UI/slowUiTick.js)), only calling `setTitle` when something changes ([`renderUi.js`](./behavior_pack/scripts/UI/renderUi.js)).
- **Spawning UI Elements (`#collection_length`):** Uses `collection_panel` factories ([`hud_crosshair_overlay.json`](./resource_pack/ui/hud_crosshair_overlay.json), [`round_complete_curtain.json`](./resource_pack/ui/main_screen/round_complete_curtain.json)) that switch `#collection_length` from `0` to `1` to create the hitmarker and round-complete curtain so their animations play cleanly.

### 2. 3D Math & Line-of-Sight Detection (Script API)
- **Cage Detector Math:** Calculates 3D distance, height difference (ΔY), compass direction, and walking ETA live in the UI.
- **Looking at Midnight Prayer Check:** Checks if Midnight Prayer is within 20 blocks and inside the player's view (~106° cone using dot product ≥ 0.6), then uses `getBlockFromRay` to make sure no wall is blocking the view before triggering sanity drain and screen static.

### 3. Entity States & Client-Server Sync
- **Instant Visual Feedback:** Uses `client_sync: true` entity properties (`ibexx_itc:is_shooting`, `ibexx_itc:has_slowness`) so when server scripts or entity events update a property, client animations and Molang queries react right away.
- **Event-Based States:** Switches entity behaviors and effects cleanly with component groups and events (`normal_movement_event`, `curtain_close_event`, `static_low_sanity_event`).

### 4. Round Lifecycle, Resets & Multiplayer Safety
- **Lobby & Round Transitions:** Tracks players entering the waiting room (up to 3 players), runs the start countdown, and locks the door with barriers once a match begins ([`gameStarter.js`](./behavior_pack/scripts/gameStarter.js)).
- **Clean Resets:** Handles normal round endings ([`roundCompleted.js`](./behavior_pack/scripts/RoundBegin/RoundOperations/roundCompleted.js)), mid-round restarts ([`restartRound.js`](./behavior_pack/scripts/RoundBegin/RoundOperations/restartRound.js)), and early exits ([`finishRoundEarly.js`](./behavior_pack/scripts/RoundBegin/RoundOperations/finishRoundEarly.js)) by stopping active game functions, despawning cages/coins/ghosts, and resetting player and world state ([`resetStats.js`](./behavior_pack/scripts/resetStats.js)).
- **Join & Leave Cleanup:** Sends joining players to the menu or lobby depending on world state ([`playerJoin.js`](./behavior_pack/scripts/Player/playerJoin.js)), and when someone leaves, updates active votes, cancels their timers, and removes their entries from `Map`s and `PlayerCache` so nothing leaks ([`playerLeave.js`](./behavior_pack/scripts/Player/playerLeave.js)).
- **Saved Progress:** Uses Bedrock `DynamicProperties` to save NPC dialogue choices and world state.

### 5. Live Debugging
- **VS Code Debugger:** Configured [`.vscode/launch.json`](./.vscode/launch.json) (`minecraft-js`) for live breakpoints, call stacks, and variable inspection while the game is running.

---

## 📥 Project Status & License

**Inside the Cage** is still in development. A playable `.mcpack` build will be released once it's ready.

Published for portfolio viewing under [LICENSE](./LICENSE) (All Rights Reserved).
