# Stretched 4:3 on Hyprland

Play Windows(Currently Sokudo Client) at **1920×1440 stretched across a 2560×1440 monitor**, at full refresh
rate, without touching the game. One key turns it on, one turns it off.

- **Super+F9**: stretch on
- **Super+Shift+F9**: stretch off (everything goes back exactly as it was)

A Hyprland screen shader (Catmull-Rom + mild sharpening) does the stretch. Nothing
runs in the background; it costs about 1 W of GPU while on and nothing while off.

## Install on another computer

Needs Hyprland with the Lua config (tested on 0.57.2) and a monitor exactly 2560 px wide.

1. Copy the files:
   ```sh
   cp hypr/stretch.lua ~/.config/hypr/
   mkdir -p ~/.config/hypr/shaders
   cp hypr/shaders/stretch-4x3.frag ~/.config/hypr/shaders/
   ```
2. Add this as the **last line** of the config file your session loads
   (on the main PC that is `~/.config/hypr/hyprland-noctalia.lua`; elsewhere it may be
   `hyprland.lua`):
   ```lua
   require("stretch")
   ```
   If that config doesn't already add `~/.config/hypr` to Lua's search path, put this
   line above it (the main PC's config has it):
   ```lua
   package.path = (os.getenv("HOME") or "") .. "/.config/hypr/?.lua;" .. package.path
   ```
3. Saving the config reloads Hyprland, which can drop the monitor to 60 Hz.
   Set the refresh rate back (nwg-displays **Apply**, or your monitor line).
4. Check: `hyprctl binds | grep -c 'key: F9'` should print `2`.

## Notes

- The bar commands (`noctalia msg bar-hide` / `bar-show`) do nothing without Noctalia.
  With another bar, hide it some other way, or it gets stretched over the game.
- Never use `hyprctl reload` to turn stretch off; use Super+Shift+F9.
- Change the resolution: see `PLAN.md`. Only the width can change for now
  (height must stay 1440).
- Full background, measurements and undo steps: `PLAN.md`.
