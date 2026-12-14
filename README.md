<p align="center">
  <img src="assets/stretchland-banner.png" alt="Stretchland: a stretched resolution utility for Hyprland" width="760">
</p>

<p align="center">
  A stretched resolution utility for windows on <b>Hyprland</b>.<br>
  Turn it on and off with a keybind. Full refresh rate, no monitor mode changes.
</p>

## Features

- **Stretches one window to fill your monitor.** Pick the window, pick the aspect ratio, and the resolution is worked out for you.
- **Two shaders:** `quality` (15 texture reads and sharpened) or `performance` (3 texture reads per pixel, no sharp).
- **Nothing runs in the background.** The script only runs when you press the key.
- **Clean off switch.** Turning it off puts every setting back.
- **Tells you what's wrong.** you will get a Hyprland notification telling you what is misconfigured.

| Key | Action |
|---|---|
| Super+F9 | Stretch on |
| Super+Shift+F9 | Stretch off |

## Requirements

- Hyprland with the Lua config (tested on 0.57.2)
- Monitor at scale 1

## Install

```sh
mkdir -p ~/.config/hypr/shaders
cp hypr/stretch.lua ~/.config/hypr/
cp hypr/shaders/*.frag ~/.config/hypr/shaders/
```

Add this to the end of your Hyprland config (usually `~/.config/hypr/hyprland.lua`):

```lua
require("stretch")
```

If Hyprland can't find it, add this line above it:

```lua
package.path = (os.getenv("HOME") or "") .. "/.config/hypr/?.lua;" .. package.path
```

Then edit the settings in `stretch.lua` (below). Saving reloads Hyprland. If your
monitor drops to 60 Hz after that, set the refresh rate again.

## Settings

Everything you need is in the `SETTINGS` block at the top of `~/.config/hypr/stretch.lua`.

| Setting | What it does |
|---|---|
| `name` | Window name shown in warnings |
| `class`, `title` | Which window to stretch. Run `hyprctl clients` with the window you want to specify opened, and copy that class. `title = ""` matches by class only |
| `aspect` | Ratio to stretch from: `{ 4, 3 }`, `{ 5, 4 }`, `{ 16, 10 }`... |
| `shader` | `"quality"` or `"performance"` |
| `monitor` | `""` for the monitor the specified window is on, or a name from `hyprctl monitors` |
| `key_on`, `key_off` | Keybinds |
| `hide_bar`, `show_bar` | Commands to hide and show your bar, or `""` if you have none |

The windows width comes from your monitor height and `aspect` (1440 × 4 ÷ 3 = 1920), so
you never type a resolution. If stretch is on when you save, turn it off and on again.

## Shaders

In `~/.config/hypr/shaders/`:

- `stretch-quality.frag`: sharper. 15 texture reads per pixel. You can change `SHARPNESS`
  (0.0 to 1.0). Above about 0.5 you get white halos.
- `stretch-performance.frag`: 3 texture reads per pixel, no sharpening, and a little softer.


Leave the `#define TARGET_W`, `TARGET_H` and `SRC_W` lines alone. `stretch.lua` fills them
in when stretch turns on.

## If it doesn't turn on

If the shader fails on keybind press, you get a Hyprland notification saying why, and it will not run.

| Message | Fix |
|---|---|
| `... is not open` | Open the window, or check `class` and `title` |
| `monitor "..." not found` | Check the name in `hyprctl monitors`, or use `""` |
| `... is not at scale 1` | Set that monitor's scale to 1 |
| `aspect ratio is not narrower than ...` | Pick an aspect narrower than your monitor |
| `shader "..." not found` | Use `"quality"` or `"performance"`, and check the files are in `~/.config/hypr/shaders/` |
| `shader is missing a #define line` | Put the three `#define` lines back |

## Performance

- **Off:** no cost.
- **While on:** Hyprland has to draw every frame itself, and the
  cursor is drawn in software so it stretches too. On top of that the shader costs 15
  (quality) or 3 (performance) texture reads per pixel. Like any screen shader.

## Notes

- Turn it off with Super+Shift+F9, not `hyprctl reload`.
- Don't use the windows own fullscreen key while it's on.
- Another monitor with the exact same resolution gets stretched too.

## License

MIT. See `LICENSE`.
