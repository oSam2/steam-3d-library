local logger     = require("logger")
local millennium = require("millennium")

local function on_load()
    logger:info("Steam 3D Library loaded (Millennium " .. millennium.version() .. ")")
    millennium.ready()
end

local function on_unload()
    logger:info("Steam 3D Library unloaded")
end

local function on_frontend_loaded()
    logger:info("Steam 3D Library frontend ready")
end

return {
    on_frontend_loaded = on_frontend_loaded,
    on_load = on_load,
    on_unload = on_unload,
}
