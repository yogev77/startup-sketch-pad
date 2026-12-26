# Startup Sketch Pad

Add PS5 DualSense and Xbox controls to a browser game with one JavaScript module. Read both sticks, analog triggers and standard buttons. No account, dependency, server, network requests or build step. MIT licensed.

**Building a game?** Copy [pad.mjs](pad.mjs) and [LICENSE](LICENSE) into your project. **Playing a keyboard game?** Try the optional [Chrome mapper](#keyboard-mapper).

## Add a script to an existing keyboard game

If you control the game HTML, copy [keyboard.js](keyboard.js) and the MIT license into your game. Add this line **inside the game document**. Players need no extension.

```html
<script defer src="./keyboard.js" data-layout="wasd"></script>
```

Use `wasd`, `arrows` or `bike`. Try [the keyboard demo](examples/keyboard.html) on localhost. For embedded play, allow gamepad access on the iframe, focus the game and release all buttons before playing. The script reads a standard controller locally. It does not accept key commands from the host. It releases held keys on blur or disconnect and skips editable fields.

The left stick and D-pad move. Triggers send forward and back. The four face buttons send Space, Escape, C and Enter in south, east, west, north order. Bumpers send Q and E. Bike mode uses the cycling controls listed below. Options and Menu are reserved. Call `window.stopSketchKeyboard()` to stop. Use either this script or your own native input implementation to avoid duplicate actions.

This sends synthetic keyboard events, which some games ignore. The script reports `mapped: true` with public key labels to its parent, never a successful native input claim. Set `data-announce="false"` to disable this. For a third-party game you cannot edit, the optional extension remains available.

## Try the input monitor

From the repository root run `python3 -m http.server 8080 --bind 127.0.0.1`. Open [the local demo](http://127.0.0.1:8080/examples/), focus the page and press a button. The monitor shows both sticks, trigger pressure and button states. It uses local files only.

## Integrate with a game

```js
import {connectPad} from './pad.mjs'

const stop = connectPad((pad, taps) => {
  // Replace these with your game’s movement and jump functions.
  setControllerVelocity(...(pad?.left ?? [0, 0]))
  if (taps.includes('south')) {
    jump()
    return true
  }
  return !!pad?.left.some(Boolean)
}, { controls: {left: 'Move', south: 'Jump'} })

// Call stop() on scene teardown.
```

Use a separate input channel for keyboard and touch. The first connected standard controller wins. The callback gets null once on disconnect or lost focus so you can clear held input. The second argument lists newly pressed buttons. Read held buttons from `pad.pressed` and analog values from `pad.values`. Stick axes range from −1 to 1, with positive Y down. The radial deadzone defaults to 0.16. For your own loop, call `readPad(gamepad, deadzone)` directly.

| Field | DualSense | Xbox |
|---|---|---|
| south / east / west / north | × / ○ / □ / △ | A / B / X / Y |
| lb / rb / lt / rt | L1 / R1 / L2 / R2 | LB / RB / LT / RT |
| ls / rs | L3 / R3 | Stick clicks |
| select / start | Create / Options | View / Menu |
| up / down / left / right under pressed | D-pad | D-pad |
| left / right on the state object | Analog sticks | Analog sticks |

Use HTTPS or localhost. Cross-origin players must allow gamepad access on the iframe. Device support depends on browser and OS mappings. Home buttons can be reserved. Adaptive triggers, touchpad gestures and haptics are outside this library. Tests use simulated standard layouts. Hardware coverage reports are welcome.

## Embedded games

Works standalone. In a frame, connectPad announces support to the immediate parent and answers a parent message of type `sketch-pad:query:v1`. The reply contains `{type: 'sketch-pad:ready:v1', controls, used}`. A true return from the synchronous callback during non-neutral input sets used once per session. Return true only after your game handles the action. Labels are public, limited to known controls and 32 characters per label. Avoid personal data. Set `announce: false` to disable messages. No raw input, device IDs, URLs or credentials are sent.

Startup Sketch can display a controller badge and these hints. Other hosts can implement the same protocol. Validate the sending frame and exact game origin, render labels as text and treat status as self-reported. Reserve a long Options or Menu press for the host when embedded in Startup Sketch.

## Keyboard mapper

In desktop Chrome, open chrome://extensions, enable Developer mode, choose Load unpacked and select the **extension** folder. Open a standalone HTTPS game or launch one in Startup Sketch. Choose arrows or WASD in the extension, apply, then focus the game and release all buttons. Reapply after reloading. Select Native controls only to stop.

Left stick and D-pad move. Right stick sends arrows. South, east, west and north send Space, Escape, C and Enter. Triggers send forward and back. Bumpers send Q and E. Stick clicks send Shift and R. View sends Tab. Menu sends P only in standalone mode.

**Jetpack City** has a cycling preset. For the redirected game, allow access to the displayed GitHub Pages host. Click inside the game after applying. R2 / RT pedals, L2 / LT brakes, left stick steers, R1 / RB sprints, × / A hops, ○ / B toggles the jetpack, △ / Y changes view and □ / X toggles labels. Drag to look around with the mouse.

The extension uses the active tab, local layout preferences by game path and optional access to a game host for the embedded player. Review or revoke grants in Chrome. It sends synthetic keyboard events. Games requiring trusted events, nested or redirected frames, mouse controls and nonstandard pads may not work. Leave it off for native games.

## Community

See [CONTRIBUTING.md](CONTRIBUTING.md) for testing and compatibility reports and [AGENTS.md](AGENTS.md) for coding agents.
