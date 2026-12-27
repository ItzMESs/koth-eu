-- Hotbar on the right: 4 = heal, 5 / 6 / 7 = your three killstreaks (pick them with K)

local state = { streak = 0, used = {}, killstreaks = {}, selected = {}, prestige = 0, slots = 3, hotbarTest = false }
local KS = {}
local uavBlips = {}

local HEAL_COOLDOWN = 30000      -- ms between heals
local HEAL_TIME = 2000           -- ms the bandage animation takes
local healReadyAt = 0
local healing = false

local lastHeal = nil
local function hud()
    state.heal = { readyIn = math.max(0, healReadyAt - GetGameTimer()), cooldown = HEAL_COOLDOWN, healing = healing, test = state.hotbarTest or false }
    Plus.Send("ks", "hud", state)
    -- slot 4 lives in the weapon bar of koth-hud
    local boost = state.boost or { money = 1, xp = 1 }
    local key = ("%s|%s|%s|%s|%s"):format(healReadyAt, healing, state.heal.test, boost.money, boost.xp)
    if key ~= lastHeal and GetResourceState("koth-hud") == "started" then
        lastHeal = key
        exports["koth-hud"]:SendUIMessage({ heal = state.heal, boost = boost })
    end
end

RegisterNetEvent("KOTH-Plus:State")
AddEventHandler("KOTH-Plus:State", function(s)
    state = s
    KS = {}
    for _, k in ipairs(s.killstreaks or {}) do KS[k.id] = k end
    hud()
end)

RegisterCommand("killstreaks", function()
    Plus.Open("ks", state)
end, false)
RegisterKeyMapping("killstreaks", "Choose killstreaks", "keyboard", "K")

RegisterNUICallback("ksSelect", function(data, cb)
    TriggerServerEvent("KOTH-Plus:SetKillstreaks", data.list or {})
    Plus.Close()
    cb("ok")
end)

-- ---------- 4: heal ----------
local function useHeal()
    local ped = PlayerPedId()
    if healing or IsEntityDead(ped) or IsPedInAnyVehicle(ped, false) then return end
    if not state.hotbarTest and GetGameTimer() < healReadyAt then
        TriggerEvent("KOTH-Plus:Notify", ("Heal ready in %ds"):format(math.ceil((healReadyAt - GetGameTimer()) / 1000)), "error")
        return
    end
    if GetEntityHealth(ped) >= GetEntityMaxHealth(ped) then
        TriggerEvent("KOTH-Plus:Notify", "You already have full health.", "info")
        return
    end
    healing = true
    hud()
    Citizen.CreateThread(function()
        local dict = "missheistdockssetup1clipboard@idle_a"
        RequestAnimDict(dict)
        local t = GetGameTimer() + 1000
        while not HasAnimDictLoaded(dict) and GetGameTimer() < t do Wait(10) end
        TaskPlayAnim(ped, dict, "idle_a", 4.0, -4.0, HEAL_TIME, 49, 0, false, false, false)
        local done = GetGameTimer() + HEAL_TIME
        while GetGameTimer() < done do
            Wait(0)
            if IsEntityDead(ped) then healing = false hud() return end
            DisableControlAction(0, 24, true)
            DisableControlAction(0, 25, true)
        end
        if not IsEntityDead(ped) then
            SetEntityHealth(ped, GetEntityMaxHealth(ped))
            PlaySoundFrontend(-1, "Health_Pickup", "DLC_HEIST_HACKING_SNAKE_SOUNDS", true)
        end
        StopAnimTask(ped, dict, "idle_a", 1.0)
        healing = false
        healReadyAt = GetGameTimer() + HEAL_COOLDOWN
        hud()
    end)
end

-- ---------- 5 / 6 / 7: killstreak in that slot ----------
local function useSlot(i)
    if IsEntityDead(PlayerPedId()) then return end
    local id = (state.selected or {})[i]
    local k = id and KS[id]
    if not k then return end
    if state.hotbarTest or (not (state.used or {})[id] and (state.streak or 0) >= k.kills) then
        TriggerServerEvent("KOTH-Plus:UseKillstreak", id)
    else
        TriggerEvent("KOTH-Plus:Notify", ("%s needs %d kills in a row"):format(k.label, k.kills), "error")
    end
end

RegisterCommand("+hotbar4", useHeal, false)
RegisterCommand("-hotbar4", function() end, false)
RegisterKeyMapping("+hotbar4", "Hotbar 4: heal", "keyboard", "4")
for i, key in ipairs({ "5", "6", "7" }) do
    RegisterCommand("+hotbar" .. key, function() useSlot(i) end, false)
    RegisterCommand("-hotbar" .. key, function() end, false)
    RegisterKeyMapping("+hotbar" .. key, "Hotbar " .. key .. ": killstreak " .. i, "keyboard", key)
end

-- koth-hud may start after us: send slot 4 once it is up
Citizen.CreateThread(function()
    Wait(5000)
    lastHeal = nil
    hud()
end)

AddEventHandler("koth-core:PlayerDied", function() healing = false end)

-- ---------- effects ----------
local function strike(target, count, spread, delay, kind)
    local ped = PlayerPedId()
    Citizen.CreateThread(function()
        local untilT = GetGameTimer() + delay
        while GetGameTimer() < untilT do
            DrawMarker(1, target.x, target.y, target.z - 1.0, 0, 0, 0, 0, 0, 0, spread * 2.0, spread * 2.0, 60.0, 239, 68, 68, 90, false, false, 2, false, nil, nil, false)
            Wait(0)
        end
        for i = 1, count do
            local a = math.random() * math.pi * 2
            local r = math.random() * spread
            AddOwnedExplosion(ped, target.x + math.cos(a) * r, target.y + math.sin(a) * r, target.z, kind, 1.0, true, false, 1.0)
            Wait(250)
        end
    end)
end

RegisterNetEvent("KOTH-Plus:KillstreakGo")
AddEventHandler("KOTH-Plus:KillstreakGo", function(id)
    local ped = PlayerPedId()
    local k = KS[id]
    Plus.Send("bigmsg", "show", { title = (k and k.label or id):upper(), sub = "Killstreak activated", color = "red" })

    if id == "rcxd" then
        TriggerEvent("KOTH-Killstreak:RCXD")      -- koth-main/client/rcxd.lua
    elseif id == "supply" then
        SetEntityHealth(ped, GetEntityMaxHealth(ped))
        local _, w = GetCurrentPedWeapon(ped, true)
        if w and w ~= GetHashKey("WEAPON_UNARMED") then AddAmmoToPed(ped, w, 250) end
    elseif id == "airstrike" or id == "precision" or id == "cluster" then
        local target = Plus.RayFromCamera(500.0)
        if not target then
            local c = GetEntityCoords(ped)
            local f = GetEntityForwardVector(ped)
            target = c + f * 60.0
        end
        if id == "airstrike" then strike(target, 3, 8.0, 5000, 5)
        elseif id == "precision" then strike(target, 1, 1.0, 2000, 5)
        else strike(target, 6, 20.0, 5000, 5) end
    end
end)

-- UAV pings from the server: red blips on enemies for 30 seconds
RegisterNetEvent("KOTH-Plus:UavPing")
AddEventHandler("KOTH-Plus:UavPing", function(enemies, by)
    for _, b in pairs(uavBlips) do RemoveBlip(b) end
    uavBlips = {}
    if not enemies then return end
    for _, e in ipairs(enemies) do
        local b = AddBlipForCoord(e.x, e.y, e.z)
        SetBlipSprite(b, 1)
        SetBlipColour(b, 1)
        SetBlipScale(b, 0.75)
        SetBlipAsShortRange(b, false)
        uavBlips[#uavBlips + 1] = b
    end
end)

RegisterNetEvent("KOTH-Plus:KillstreakUsed")
AddEventHandler("KOTH-Plus:KillstreakUsed", function(info)
    Plus.Send("toast", "show", { text = info.by .. " called in " .. info.label, kind = "ks" })
end)
