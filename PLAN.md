# Stretched resolution on Hyprland: plan

Goal: play Sokudo (protox.io) at 1920×1440 stretched across the 2560×1440
monitor, at 144 Hz, with nothing changed inside the game and no measurable
performance cost. Off by default; one key turns it on, another turns it off.

## Status (2026-12-09)

- **Done and tested:** step 1 (shader), step 2 (bar hide/show), step 3a/3b
  (`~/.config/hypr/stretch.lua` written, loaded at runtime with `dofile`, on/off
  tested in the Sokudo menu: no Lua errors, clean edges, off restores every value).
- **Done:** step 3c. `require("stretch")` is the last line of
  `hyprland-noctalia.lua`; after the reload: exactly two F9 binds, no config
  errors, 143.97 Hz after Apply. The binds now load at login and on every reload,
  so no `dofile` is needed. `stretch.lua` is now loaded by Hyprland, so saving it
  triggers an autoreload (Apply 144 Hz after).
- **Done:** step 4 (casual match, 2026-12-09). 143.97 Hz with stretch on and off;
  no hitches, mouse feel unchanged (user). GPU, in game: off 37% @ 935 MHz, 8.4 W;
  on 37% @ 1408 MHz, 9.6 W. The extra ~1 W is the floor for this method: off,
  fullscreen Sokudo is scanned out directly; on, Hyprland composites and shades
  2560×1440 every frame. Off restored shader, cursor 2, damage tracking 2, bar
  (reserved 49), window props (rounding 10, border 2) and real fullscreen.
  The watcher script used for this had a bug (it took the wrong line as the
  window address, so window size/props weren't logged): fix it before reusing it.
- **Re-measured with the Catmull-Rom + CAS shader** (casual match, 2026-12-09,
  ~2 min off then ~2 min on, same match). GPU ran at full boost in both halves
  this time (heavier scene or power mode than step 4), so compare within the run:
  off 40.6% @ 2380 MHz, 29.1 W; on 46.1% @ 2431 MHz, 30.2 W. Extra cost of
  stretch ≈ +1.1 W, the same as step 4 with the 1-lookup shader, so the 15-lookup
  shader adds nothing measurable. 143.97 Hz on and off. On: 1920×1440 at 0,0,
  fullscreen 0/2, floating, props 0/0/true/true. Off: shader empty, cursor 2,
  damage tracking 2, reserved 49, 2560×1440 fullscreen 2/2, not floating,
  rounding 10, border 2. The watcher's address bug is fixed.
- **Decided against:** auto-pausing the stretch on workspace switch (possible via
  the `workspace.active` event). To use other windows, press Super+Shift+F9.
- **Untested:** the shader's `textureSize == 2560` guard for the laptop panel; the
  panel was off during testing. Only matters when playing with both monitors on.
- **Later, maybe (user decided to keep it Sokudo-only for now):** a general
  version that stretches the focused window and remembers its state, for other games.

## How it works

1. Sokudo runs as a borderless 1920×1440 window at the top-left of HDMI-A-1.
   The game sees a real 1920×1440 window, so nothing is faked in the page.
2. A Hyprland screen shader stretches the left 1920 px of HDMI-A-1 across the
   full 2560 px. One texture lookup per pixel, done in the compositing pass
   Hyprland already runs. There's no second compositor and no second vsync,
   unlike gamescope.
3. While it's on, Hyprland draws the cursor in software, so the cursor gets
   stretched along with the picture and menu clicks land where they look.
   Pointer-lock aiming is unaffected either way.
4. While it's on, damage tracking is off (`debug.damage_tracking = 0`): the shader
   moves pixels sideways, so partial redraws leave black and doubled areas.
   Sokudo redraws its whole window every frame anyway.

## Rules for whoever does this (human or Claude)

- Competitive client: nothing may add input lag, hitching or idle cost. When
  stretch is off, every setting must be exactly what it was before.
- Never touch Sokudo's code or the game page. Never use Quick CSS for this.
- `~/.config/hypr/monitors.lua` has a policy: no per-monitor lines. Don't edit it.
- **Never use `hyprctl reload` to turn stretch off.** It resets HDMI-A-1 to
  `preferred`, which is 2560×1440 @ **59.95 Hz** on this monitor. Undo each
  setting on its own instead. If a reload happens by accident, fix it with
  nwg-displays **Apply** or:
  `hyprctl eval 'hl.monitor({ output = "HDMI-A-1", mode = "2560x1440@144", position = "auto", scale = 1 })'`
- **Autoreload is on** (`misc:disable_autoreload` = false): saving any config file
  Hyprland has loaded (`hyprland-noctalia.lua`, and `stretch.lua` once it is
  required) triggers a reload, which drops HDMI-A-1 to 59.95 Hz. After such a save,
  Apply 144 Hz again. Writing a file nothing requires yet does not reload.
- Check with the user before each change.
- While stretch is on, the user can't get back to the terminal. Don't ask them to
  switch windows mid-test: run a read-only background watcher that records the
  state ~2 s after the shader turns on and again after it turns off (shader,
  cursor, damage tracking, reserved space, refresh rate, Sokudo's size/position/
  fullscreen state and its `rounding`/`border_size`/`no_shadow`/`no_anim` via
  `hyprctl getprop`), then let the user press the keys from inside the game.
- Test every step in a casual match before ranked.

## Facts already checked (2026-12-09)

- Hyprland 0.57.2, Lua config. **The session loads
  `~/.config/hypr/hyprland-noctalia.lua`** (started via `hyprland-noctalia-session`
  with `--config`), not `hyprland.lua`. Its requires are at lines 116–121.
  `hyprctl keyword` doesn't work here; use `hyprctl eval '<lua>'`.
  API stubs: `/usr/share/hypr/stubs/hl.meta.lua` (dispatcher arguments are not
  in the stubs; they were found in the Hyprland binary's error strings).
- HDMI-A-1: 2560×1440 @ 143.97 Hz, at 0x0, driven by the NVIDIA RTX 4050 (Hyprland's
  primary GPU, `AQ_DRM_DEVICES=/dev/dri/nvidia-dgpu:/dev/dri/amd-igpu`).
  eDP-1 (laptop panel): 1920×1080 @ 144, at 2560x0, on the AMD iGPU. The user
  usually turns eDP-1 off for the session (nwg-displays Apply) when gaming.
- NVIDIA refuses custom modes (1920×1440 modeline fails the atomic test
  commit), so changing the monitor mode is out. gamescope works but hitches
  when nested on NVIDIA + Hyprland.
- **Settings to restore when stretch is off (defaults):**
  `decoration.screen_shader` empty, `cursor.no_hardware_cursors` `2`,
  `debug.damage_tracking` `2`. After "off", `getoption decoration:screen_shader`
  reads `""` with `set: true` instead of `[[EMPTY]]` / `set: false`: harmless, and
  back to `[[EMPTY]]` at the next login.
- Sokudo's window class: `sokudo-client`, title `Sokudo Client` (DevTools
  windows share the class, so match the title too). Normal play state:
  2560×1440 at 0,0, fullscreen internal 2 / client 2, not floating.
- Dispatcher arguments (tested):
  - `hl.dsp.window.fullscreen_state({ internal, client, action = "set", window })`
  - `hl.dsp.window.float({ action = "enable"|"disable", window })`
  - `hl.dsp.window.resize({ x, y, window })`, `hl.dsp.window.move({ x, y, window })`
  - `hl.dsp.window.set_prop({ prop, value, window })`; window = `"address:0x…"`.
- Per-window props (tested): `rounding`, `border_size`, `no_shadow`, `no_anim`.
  `no_border`/`no_rounding` do **not** exist as window props in 0.57 (they are
  workspace-rule fields). Boolean props take `1`; a Lua `true` is rejected with
  "hl.window.set_prop: 'value' is required" (shows as a Lua runtime error).
  `value = "unset"` returns a prop to the global value (rounding 10, border 2).
- Noctalia: `noctalia msg bar-hide` hides all bars and releases their reserved
  space (HDMI-A-1 reserved top 49 → 0); `bar-show` restores it (→ 49). Runtime
  only. The user has no dock; the hover bottom bar reserves no space.
- Screen-shader format (from Hyprland's own passthru shader):
  `#version 300 es`, `in vec2 v_texcoord`, `uniform sampler2D tex`, `out vec4 fragColor`.

## Steps

### 1. Shader file (done)

`~/.config/hypr/shaders/stretch-4x3.frag` is the source of truth; read it rather
than copying code here. Since 2026-12-09 it is **Catmull-Rom (bicubic) horizontal
stretch + mild CAS-style sharpening (0.3)**, 15 texture lookups per pixel; it only
stretches a 2560-wide texture and never samples past game column 1920.
Compared in game via temporary live binds against: plain bilinear (the first
version, `texture(tex, vec2(v_texcoord.x * 0.75, v_texcoord.y))`: slightly soft),
sharp-bilinear (crisper but blocky), sharp-bilinear + CAS 0.3, CAS 1.0 (white
halos) and Catmull-Rom alone. The user picked Catmull-Rom + CAS. Its GPU cost
has not been measured separately from step 4 (which used plain bilinear).
Check with `glslangValidator -S frag <file>` after editing.

Tested: `v_texcoord.x = 0` is the left edge (the left 1920 px get stretched).
Without `debug.damage_tracking = 0` the result shows growing black areas and
doubled strips; with it, the picture is clean.

### 2. Hide the Noctalia bar while stretch is on (done)

The window can't be Hyprland-fullscreen (that forces it to 2560 wide), so
Noctalia's hide-on-fullscreen doesn't apply. The toggle hides the bar itself:
`noctalia msg bar-hide` when stretch turns on, `noctalia msg bar-show` when it
turns off. Tested: reserved space is released and restored exactly.

Screen shaders always make Hyprland composite (no direct scanout), so
floating vs fullscreen makes no performance difference while stretch is on.

### 3. Toggle functions

**3a/3b (done):** `~/.config/hypr/stretch.lua` exists and is the source of truth;
read it rather than copying code here. Super+F9 = on, Super+Shift+F9 = off.

- **On:** `hl.config` sets shader, `no_hardware_cursors = true`, `damage_tracking = 0`;
  `noctalia msg bar-hide`; Sokudo window: fullscreen_state 0/0, float, props
  `rounding 0`, `border_size 0`, `no_shadow 1`, `no_anim 1`, resize 1920×1440,
  move 0,0, then fake fullscreen (internal 0 / client 2). Sokudo does not resize
  itself to 2560 afterwards (tested). The player shouldn't press F11 while stretch is on.
- **Off:** `noctalia msg bar-show`; `hl.config` sets shader `""`, cursor `2`,
  damage tracking `2`; Sokudo window: fullscreen_state 0/0, props `"unset"`,
  float disable, then real fullscreen (2/2). No `hyprctl reload`.

**3c (open):** add `require("stretch")` to `~/.config/hypr/hyprland-noctalia.lua`
after line 121 (`pcall(require, "user_app_binds")`). Saving that file causes one
autoreload: be ready to Apply 144 Hz in nwg-displays right after. Then check
`hyprctl binds` shows exactly two F9 binds and the refresh rate is 143.97.

### 4. Measure: it must not cost performance (open)

With stretch off, then on, in the same lobby or casual match:
- `hyprctl monitors` still says `@143.97` both times.
- Sokudo's FPS counter: about the same, or higher with stretch on (fewer pixels).
- Mouse feel: flick tests, no added lag. No hitch every 10–30 s (the gamescope symptom).
- `nvidia-smi` GPU use: the shader plus damage tracking off add at most a few percent.
- Menus: click buttons near all four corners; they must react where the cursor is.
- Off again: everything identical to before (shader empty, cursor 2, damage
  tracking 2, 144 Hz, bar back, Sokudo in real fullscreen).

If any of these fail and can't be fixed, undo completely (below).

## Undo completely

1. Delete `~/.config/hypr/stretch.lua`, the `require("stretch")` line in
   `~/.config/hypr/hyprland-noctalia.lua` (if 3c was done; saving it reloads, so
   Apply 144 Hz after) and `~/.config/hypr/shaders/stretch-4x3.frag`.
2. `hyprctl eval 'hl.config({ decoration = { screen_shader = "" }, cursor = { no_hardware_cursors = 2 }, debug = { damage_tracking = 2 } })'`
3. `noctalia msg bar-show` if the bar is hidden.
