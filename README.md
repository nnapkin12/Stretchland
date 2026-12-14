<p align="center">
  <img src="assets/stretchland-banner.png" alt="Stretchland: a stretched resolution utility for Hyprland" width="760">
</p>

<p align="center">
  <a href="https://hypr.land"><img src="https://img.shields.io/badge/Hyprland-0.57%2B-58E1FF?logo=hyprland&logoColor=white" alt="Hyprland 0.57+"></a>
  <a href="hypr/stretch.lua"><img src="https://img.shields.io/badge/config-Lua-2C2D72?logo=lua&logoColor=white" alt="Lua config"></a>
  <img src="https://img.shields.io/badge/version-0.2.0-blue" alt="Version 0.2.0">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

<p align="center">
  A stretched resolution utility for windows on <b>Hyprland</b>.<br>
  Turn it on and off with a keybind. Full refresh rate, no monitor mode changes.
</p>

<p align="center">
  <a href="#features">Features</a> ·
  <a href="#install">Install</a> ·
  <a href="#settings">Settings</a> ·
  <a href="#if-it-doesnt-turn-on">Troubleshooting</a>
</p>

## Features

- **Any stretched resolution.** change your Lua config to a cusotom res, like `{ 1440, 1080 }` or `{ 1280, 960 }`, and the window gets stretched to fill your monitor.
- **Two shaders:** `quality` (sharpened, 15 or 25 texture reads per pixel) or `performance` (no sharpening, 3 texture reads per pixel at any resolution).
- **Nothing runs in the background.** The script only runs when you press the key.
- **Easy off switch.** Turning it off puts every setting back.
- **Tells you what's wrong.** if the effect doesnt apply, you will get a Hyprland notification telling you what is misconfigured.

| Key | Action |
|---|---|
| Super+F9 | Stretch on |
| Super+Shift+F9 | Stretch off |

> [!NOTE]
> You copy a Lua file and two shaders into your Hyprland
> config and set which window to stretch. If you're comfortable editing `hyprland.lua`, setup
> takes a few minutes. I use noctalia and set a window class already so change those first.

---

# Setup

## Requirements

- Hyprland with the Lua config (tested on 0.57.2)
- Monitor at scale 1

## Install

```sh
mkdir -p ~/.config/hypr/shaders
cp hypr/stretch.lua ~/.config/hypr/
cp hypr/shaders/*.frag ~/.config/hypr/shaders/
```

Add this (below) to the end of your Hyprland config (usually `~/.config/hypr/hyprland.lua`):

```lua
require("stretch")
```

If Hyprland still can't find it, then add this line above it:

```lua
package.path = (os.getenv("HOME") or "") .. "/.config/hypr/?.lua;" .. package.path
```

Then, you edit the settings in `stretch.lua` (see below). Saving this reloads Hyprland. If your
monitor drops to 60 Hz after that, just set the refresh rate again.

## Settings

All of the settings you want to edit are going to be in the `CONFIG` table at the top of your `~/.config/hypr/stretch.lua`.

| Setting | What it does |
|---|---|
| `name` | Window name shown in warnings |
| `class`, `title` | Which window to stretch. Open the window you want to stretch, run `hyprctl clients`, and copy its class and title. `title = ""` matches by class only |
| `resolution` | Stretched resolution as `{ width, height }`: `{ 1440, 1080 }`, `{ 1650, 1080 }`, `{ 1280, 960 }`, `{ 1280, 1024 }`, `{ 1920, 1440 }`... Can't be bigger than your monitor |
| `shader` | `"quality"` or `"performance"` |
| `monitor` | `""` uses the monitor the window is on. Or a name from `hyprctl monitors` |
| `key_on`, `key_off` | Keybinds |
| `hide_bar`, `show_bar` | Commands to hide and show your bar, or `""` if you have none |

The window renders at `resolution` and gets stretched to fill your monitor. If stretch is on when you save, turn it off and on again.

**Which resolution?** Keeping your monitor's height (like 1440x1080 on a 1080p monitor, or 1920x1440 on a 1440p monitor) only stretches sideways.
It's the sharpest and the cheapest. A lower height (like 1280x960) gets stretched up and down too, so it's a little softer,
but the game or whatever window renders fewer pixels, so it usually runs faster.

## Shaders

In `~/.config/hypr/shaders/`:

- `stretch-quality.frag`: Best quality but uses more Resources. Sharp, 15 texture reads per pixel, or 25 if your
  resolution's height is lower than your monitor's. You can change `SHARPNESS` (0.0 to 1.0). Ive noticed above about 0.5 you get white halos.
- `stretch-performance.frag`: 3 texture reads per pixel at any resolution, no sharpening, and a little softer but shouldnt look anti-aliasing.

Leave the `#define TARGET_W`, `TARGET_H`, `SRC_W` and `SRC_H` lines alone. `stretch.lua` fills them
in when stretch turns on.

## If it doesn't turn on

If the affect wont enable, something is wrong when you pressed the key, you will get a Hyprland notification saying what, and nothing will change.

| Message | Fix |
|---|---|
| `... is not open` | Open the window you specified, or check you have the correct `class` and `title` set in the config |
| `monitor "..." not found` | Check your monitors the name is in `hyprctl monitors`, or use `""` |
| `... is not at scale 1` | Set that monitor's scale to 1 |
| `resolution should look like ...` | Write it as two numbers, like `resolution = { 1440, 1080 },` |
| `... is bigger than ...` | Pick a resolution no wider and no taller than your monitor |
| `... is the same as ...` | Pick a resolution smaller than your monitor, or there's nothing to stretch |
| `shader "..." not found` | Make sure you have `"quality"` or `"performance"` set in the lua config with no typo, and check the files are in `~/.config/hypr/shaders/` |
| `shader is missing a #define line` | Put the four `#define` lines back, or copy the shader from this repo again |

## Performance

- **Off:** no cost.
- **On:** Hyprland draws every frame itself, and the cursor is drawn in software so it
  stretches too. The shader adds 15 texture reads per pixel for "Quality" (25 if the height is lower than your monitor's) and 3 reads for "Performance" although you probobly wont notice a difference on any modern computer, this is made like any screen shader.

## Notes

- The Keybind to Turn stretch res off is **Super+Shift+F9**, not `hyprctl reload` or Super+F9 again.
- Don't use the window's own fullscreen key while it's on it will likely mess up the location of your window on screen.
- Another monitor with the exact same resolution gets stretched aswell.

## License

MIT. See [LICENSE](LICENSE).
