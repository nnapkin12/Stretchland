-- Stretched 4:3 for Sokudo: a 1920x1440 window, stretched across 2560x1440 by a screen shader.
-- Plan: ~/Desktop/stretch-res-plan.md. Super+F9 = on, Super+Shift+F9 = off.
-- Off restores the exact defaults: shader empty, cursor 2, damage tracking 2. Never use hyprctl reload.

local SHADER = os.getenv("HOME") .. "/.config/hypr/shaders/stretch-4x3.frag"
-- Per-window props, valid names in 0.57. Booleans take 1 (Lua true is rejected); "unset" restores the global value.
local PROPS = { rounding = 0, border_size = 0, no_shadow = 1, no_anim = 1 }

local function sokudo()
    for _, w in ipairs(hl.get_windows() or {}) do
        -- DevTools windows share the class, so match the title too.
        if w.class == "sokudo-client" and w.title == "Sokudo Client" then
            return "address:" .. tostring(w.address)
        end
    end
end

local function stretchOn()
    hl.config({
        decoration = { screen_shader = SHADER },
        cursor = { no_hardware_cursors = true },
        debug = { damage_tracking = 0 }, -- the shader moves pixels sideways, so every frame is redrawn in full
    })
    hl.exec_cmd("noctalia msg bar-hide")
    local w = sokudo()
    if not w then return end
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 0, client = 0, action = "set", window = w }))
    hl.dispatch(hl.dsp.window.float({ action = "enable", window = w }))
    for p, v in pairs(PROPS) do
        hl.dispatch(hl.dsp.window.set_prop({ prop = p, value = v, window = w }))
    end
    hl.dispatch(hl.dsp.window.resize({ x = 1920, y = 1440, window = w }))
    hl.dispatch(hl.dsp.window.move({ x = 0, y = 0, window = w }))
    -- Fake fullscreen: Hyprland keeps it 1920x1440, Sokudo is told it is fullscreen.
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 0, client = 2, action = "set", window = w }))
end

local function stretchOff()
    hl.exec_cmd("noctalia msg bar-show")
    hl.config({
        decoration = { screen_shader = "" },
        cursor = { no_hardware_cursors = 2 },
        debug = { damage_tracking = 2 },
    })
    local w = sokudo()
    if not w then return end
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 0, client = 0, action = "set", window = w }))
    for p in pairs(PROPS) do
        hl.dispatch(hl.dsp.window.set_prop({ prop = p, value = "unset", window = w }))
    end
    hl.dispatch(hl.dsp.window.float({ action = "disable", window = w }))
    hl.dispatch(hl.dsp.window.fullscreen_state({ internal = 2, client = 2, action = "set", window = w }))
end

hl.bind("SUPER + F9", stretchOn)
hl.bind("SUPER + SHIFT + F9", stretchOff)
