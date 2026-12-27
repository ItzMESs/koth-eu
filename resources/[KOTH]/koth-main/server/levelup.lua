-- ============================================================
--  Level up screen: tells the client what the new level unlocks.
--  The weapon/vehicle list is read from koth-weaponshop/ConfigWeapon.lua
--  so it always matches the shop.
-- ============================================================

local CLASS_UNLOCKS = {
    [7]  = { name = "Medic class",      icon = "fa-briefcase-medical" },
    [15] = { name = "Air vehicles",     icon = "fa-helicopter" },
    [20] = { name = "Explosives class", icon = "fa-bomb" },
    [27] = { name = "Support class",    icon = "fa-shield-alt" },
    [50] = { name = "Marksman class",   icon = "fa-crosshairs" },
}

local shopItems = nil
local function items()
    if shopItems then return shopItems end
    local code = LoadResourceFile("koth-weaponshop", "ConfigWeapon.lua")
    if not code then return {} end          -- try again next time
    local env = setmetatable({}, { __index = _G })
    local fn = load(code, "@koth-weaponshop/ConfigWeapon.lua", "t", env)
    if fn and pcall(fn) and type(env._items) == "table" then shopItems = env._items end
    return shopItems or {}
end
KothShopItems = items   -- also used by Koth:AddOwned (secret_server.lua)

local lastAsk = {}

RegisterNetEvent("KOTH-Plus:LevelUp")
AddEventHandler("KOTH-Plus:LevelUp", function(level)
    local src = source
    level = math.floor(tonumber(level) or 0)
    if level < 2 or level > 1000 then return end
    local now = GetGameTimer()
    if lastAsk[src] and now - lastAsk[src] < 1500 then return end
    lastAsk[src] = now

    local unlocks = {}
    if CLASS_UNLOCKS[level] then
        unlocks[#unlocks + 1] = { name = CLASS_UNLOCKS[level].name, icon = CLASS_UNLOCKS[level].icon, kind = "class" }
    end
    for _, it in pairs(items()) do
        if tonumber(it.lvl) == level then
            unlocks[#unlocks + 1] = { name = it.name, thumb = it.thumb, kind = it.cat }
        end
    end
    TriggerClientEvent("KOTH-Plus:LevelUnlocks", src, level, unlocks)
end)

AddEventHandler("playerDropped", function() lastAsk[source] = nil end)
