-- Stretched res for Hyprland on one Window ( tested on 0.57).
-- The specified window is made narrower and a screen shader stretches it to fill your monitor.

-- ======================== SETTINGS ========================
local CONFIG = {
    -- The window to stretch. Run `hyprctl clients` with the window open and copy its class and title.
    -- Use title = "" if the title changes while you play.
    name  = "Sokudo",          -- shown in warnings
    class = "sokudo-client",
    title = "Sokudo Client",

    -- Aspect ratio to stretch from. { 4, 3 } on a 1440p monitor renders the window at 1920x1440.
    aspect = { 4, 3 },

    -- "quality": sharper, 15 texture reads per pixel.
    -- "performance": no sharpening, 3 texture reads per pixel.
    shader = "performance",

    -- Monitor to stretch. "" = the monitor that the specified window is on, or a name from `hyprctl monitors`.
    monitor = "",

    key_on  = "SUPER + F9",
    key_off = "SUPER + SHIFT + F9",

    -- Commands that hide and show your bar. "" if you have no bar.
    hide_bar = "noctalia msg bar-hide",
    show_bar = "noctalia msg bar-show",
}
-- ==========================================================

local SHADERS = os.getenv("HOME") .. "/.config/hypr/shaders"
-- The shader with your monitor's numbers filled in. $XDG_RUNTIME_DIR is in RAM.
local ACTIVE  = (os.getenv("XDG_RUNTIME_DIR") or "/tmp") .. "/hypr-stretch.frag"

-- Window props to turn off while stretched. 1 means true; "unset" restores the default.
local PROPS = { rounding = 0, border_size = 0, no_shadow = 1, no_anim = 1 }

-- Settings changed while stretch is on. Saved on, restored off.
local SAVED_KEYS = { "decoration.screen_shader", "cursor.no_hardware_cursors", "debug.damage_tracking" }
local saved = nil

-- Only runs when stretch can't turn on.
local function warn(text)
    hl.notification.create({ text = "Stretch: " .. text, timeout = 5000, color = "rgba(ff6633ff)" })
end

local function findWindow()
    for _, w in ipairs(hl.get_windows() or {}) do
        if w.class == CONFIG.class and (CONFIG.title == "" or w.title == CONFIG.title) then
            return "address:" .. tostring(w.address), w
        end
    end
end

local function findMonitor(win)
    if CONFIG.monitor ~= "" then
        for _, m in ipairs(hl.get_monitors() or {}) do
            if m.name == CONFIG.monitor then return m end
        end
        return nil
    end
    return win.monitor or hl.get_active_monitor()
end

-- Copy the chosen shader to ACTIVE with this monitor's numbers.
local function writeShader(targetW, targetH, srcW)
    local f = io.open(SHADERS .. "/stretch-" .. CONFIG.shader .. ".frag", "r")
    if not f then return false, "shader \"" .. CONFIG.shader .. "\" not found in " .. SHADERS end
    local src = f:read("a")
    f:close()
    local n1, n2, n3
    src, n1 = src:gsub("#define TARGET_W %d+", "#define TARGET_W " .. targetW, 1)
    src, n2 = src:gsub("#define TARGET_H %d+", "#define TARGET_H " .. targetH, 1)
    src, n3 = src:gsub("#define SRC_W%s+%d+", "#define SRC_W " .. srcW, 1)
    if n1 + n2 + n3 ~= 3 then return false, "shader is missing a #define line (TARGET_W, TARGET_H, SRC_W)" end
    local out = io.open(ACTIVE, "w")
    if not out then return false, "cannot write " .. ACTIVE end
    out:write(src)
    out:close()
    return true
end

local function stretchOn()
    local w, win = findWindow()
    if not w then return warn(CONFIG.name .. " is not open, stretch not turned on") end
    local mon = findMonitor(win)
    if not mon then return warn("monitor \"" .. CONFIG.monitor .. "\" not found, stretch not turned on") end
    if mon.scale ~= 1 then return warn(mon.name .. " is not at scale 1, stretch not turned on") end

    local W, H = mon.width, mon.height
    local srcW = math.floor(H * CONFIG.aspect[1] / CONFIG.aspect[2] + 0.5)
    if srcW >= W then return warn("aspect ratio is not narrower than " .. mon.name .. ", stretch not turned on") end

    local ok, err = writeShader(W, H, srcW)
    if not ok then return warn(err) end

    if not saved then
        saved = {}
        for _, k in ipairs(SAVED_KEYS) do saved[k] = hl.get_config(k) end
    end
    -- Clear it first so Hyprland reloads the file even though the path is the same.
    hl.config({ decoration = { screen_shader = "" } })
    hl.config({
        decoration = { screen_shader = ACTIVE },
        cursor = { no_hardware_cursors = true }, -- so the cursor gets stretched too
        debug = { damage_tracking = 0 },         -- redraw the full screen every frame
    })
    if CONFIG.hide_bar ~= "" then hl.exec_cmd(CONFIG.hide_bar) end

    local pos = mon.position or {}
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 0, client = 0, action = "set", window = w }))
    hl.dispatch(hl.dsp.window.float({ action = "enable", window = w }))
    for p, v in pairs(PROPS) do
        hl.dispatch(hl.dsp.window.set_prop({ prop = p, value = v, window = w }))
    end
    hl.dispatch(hl.dsp.window.resize({ x = srcW, y = H, window = w }))
    -- Use the monitor's real position. It isn't always 0,0.
    hl.dispatch(hl.dsp.window.move({ x = pos.x or 0, y = pos.y or 0, window = w }))
    -- The window thinks it's fullscreen, but it stays narrow.
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 0, client = 2, action = "set", window = w }))
end

local function stretchOff()
    if CONFIG.show_bar ~= "" then hl.exec_cmd(CONFIG.show_bar) end
    local s = saved or {}
    hl.config({
        decoration = { screen_shader = s["decoration.screen_shader"] or "" },
        cursor = { no_hardware_cursors = s["cursor.no_hardware_cursors"] or 2 },
        debug = { damage_tracking = s["debug.damage_tracking"] or 2 },
    })
    saved = nil
    local w = findWindow()
    if not w then return end
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 0, client = 0, action = "set", window = w }))
    for p in pairs(PROPS) do
        hl.dispatch(hl.dsp.window.set_prop({ prop = p, value = "unset", window = w }))
    end
    hl.dispatch(hl.dsp.window.float({ action = "disable", window = w }))
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 2, client = 2, action = "set", window = w }))
end

hl.bind(CONFIG.key_on, stretchOn)
hl.bind(CONFIG.key_off, stretchOff)
