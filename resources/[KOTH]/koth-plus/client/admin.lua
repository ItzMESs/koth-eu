-- Admin panel (F11). Rank checks and logging happen on the server
-- (koth-main/server/admin.lua). Self tools need admin (staff) mode on.

local staffMode = false
local self = { noclip = false, invisible = false, god = false, fastrun = false, superjump = false, infammo = false }
local hotbarTest = false
local frozen = false
local spectating = nil       -- { target, pos }

local function selfState()
    return {
        noclip = self.noclip, invisible = self.invisible, god = self.god, fastrun = self.fastrun,
        superjump = self.superjump, infammo = self.infammo, spectating = spectating ~= nil, hotbarTest = hotbarTest,
    }
end

RegisterCommand("admin", function() TriggerServerEvent("KOTH-Admin:Open") end, false)
RegisterKeyMapping("admin", "Open admin panel (staff)", "keyboard", "F11")

RegisterNetEvent("KOTH-Admin:Data")
AddEventHandler("KOTH-Admin:Data", function(data)
    staffMode = data.staffMode
    hotbarTest = data.hotbarTest or false
    data.self = selfState()
    Plus.Open("admin", data)
end)

RegisterNetEvent("KOTH-Admin:Players")
AddEventHandler("KOTH-Admin:Players", function(players, reports, match, staffOnline)
    Plus.Send("admin", "players", { players = players, reports = reports, match = match, staffOnline = staffOnline })
end)

RegisterNetEvent("KOTH-Admin:PlayerInfo")
AddEventHandler("KOTH-Admin:PlayerInfo", function(info) Plus.Send("admin", "info", info) end)

RegisterNetEvent("KOTH-Admin:Bans")
AddEventHandler("KOTH-Admin:Bans", function(list, now) Plus.Send("admin", "bans", { list = list, now = now }) end)

RegisterNetEvent("KOTH-Admin:Log")
AddEventHandler("KOTH-Admin:Log", function(list, now) Plus.Send("admin", "log", { list = list, now = now }) end)

RegisterNetEvent("KOTH-Admin:NewReport")
AddEventHandler("KOTH-Admin:NewReport", function(r)
    Plus.Send("reportToast", "show", r)
    PlaySoundFrontend(-1, "Event_Message_Purple", "GTAO_FM_Events_Soundset", true)
end)

RegisterNetEvent("KOTH-Admin:HotbarTest")
AddEventHandler("KOTH-Admin:HotbarTest", function(on)
    hotbarTest = on
    Plus.Send("admin", "self", selfState())
    TriggerEvent("KOTH-Plus:Notify", "Hotbar test " .. (on and "ON: 4-7 always ready" or "OFF"), on and "success" or "info")
end)

local function myCoords()
    local ped = PlayerPedId()
    local c = GetEntityCoords(ped)
    return { x = c.x, y = c.y, z = c.z, h = GetEntityHeading(ped) }
end

-- the server checks the rank, logs it and sends this back (the waypoint is only known here)
RegisterNetEvent("KOTH-Admin:TeleportWaypoint")
AddEventHandler("KOTH-Admin:TeleportWaypoint", function() teleportToWaypoint() end)

function teleportToWaypoint()
    local blip = GetFirstBlipInfoId(8)
    if not DoesBlipExist(blip) then
        TriggerEvent("KOTH-Plus:Notify", "Set a waypoint on the map first.", "error")
        return false
    end
    local w = GetBlipInfoIdCoord(blip)
    local ped = PlayerPedId()
    local ent = IsPedInAnyVehicle(ped, false) and GetVehiclePedIsIn(ped, false) or ped
    Citizen.CreateThread(function()
        for z = 1000.0, 0.0, -50.0 do
            SetEntityCoordsNoOffset(ent, w.x, w.y, z, false, false, false)
            RequestCollisionAtCoord(w.x, w.y, z)
            Wait(25)
            local found, gz = GetGroundZFor_3dCoord(w.x, w.y, z + 0.0, false)
            if found then
                SetEntityCoordsNoOffset(ent, w.x, w.y, gz + 1.0, false, false, false)
                return
            end
        end
        SetEntityCoordsNoOffset(ent, w.x, w.y, 100.0, false, false, false)
    end)
    return true
end

RegisterNUICallback("admin", function(data, cb)
    local a = data.action
    local extra = nil
    if a == "refresh" then TriggerServerEvent("KOTH-Admin:Refresh")
    elseif a == "info" then TriggerServerEvent("KOTH-Admin:PlayerInfo", data.target)
    elseif a == "bans" then TriggerServerEvent("KOTH-Admin:Bans")
    elseif a == "log" then TriggerServerEvent("KOTH-Admin:Log")
    elseif a == "report" then TriggerServerEvent("KOTH-Admin:Report", data.id, data.what)
    elseif a == "self" then ToggleSelf(data.what)
    elseif a == "coords" then extra = myCoords()
    else TriggerServerEvent("KOTH-Admin:Action", a, data.target, data.args or {})
    end
    cb({ self = selfState(), staffMode = staffMode, coords = extra })
end)

-- ---------- admin mode / self tools ----------
local function resetSelf()
    local ped = PlayerPedId()
    self = { noclip = false, invisible = false, god = false, fastrun = false, superjump = false, infammo = false }
    SetEntityVisible(ped, true, false)
    SetEntityInvincible(ped, false)
    SetEntityCollision(ped, true, true)
    FreezeEntityPosition(ped, false)
    SetRunSprintMultiplierForPlayer(PlayerId(), 1.0)
    SetSwimMultiplierForPlayer(PlayerId(), 1.0)
    SetPedInfiniteAmmoClip(ped, false)
end

RegisterNetEvent("KOTH-Admin:StaffMode")
AddEventHandler("KOTH-Admin:StaffMode", function(on)
    staffMode = on
    if not on then
        resetSelf()
        hotbarTest = false
        if spectating then StopSpectate() end
    end
    Plus.Send("admin", "staffmode", { on = on, self = selfState() })
    TriggerEvent("KOTH-Plus:Notify", "Admin mode " .. (on and "ON" or "OFF"), on and "success" or "info")
end)

local function applySelf()
    local ped = PlayerPedId()
    SetEntityCollision(ped, not self.noclip, not self.noclip)
    FreezeEntityPosition(ped, self.noclip)
    SetEntityVisible(ped, not self.noclip and not self.invisible, false)
    SetEntityInvincible(ped, self.god)
    SetRunSprintMultiplierForPlayer(PlayerId(), self.fastrun and 1.49 or 1.0)
    SetSwimMultiplierForPlayer(PlayerId(), self.fastrun and 1.49 or 1.0)
    SetPedInfiniteAmmoClip(ped, self.infammo)
end

function ToggleSelf(what)
    if self[what] == nil then return end
    if not staffMode then
        TriggerEvent("KOTH-Plus:Notify", "Turn admin mode on first.", "error")
        return
    end
    self[what] = not self[what]
    applySelf()
    TriggerServerEvent("KOTH-Admin:Action", "self", nil, { what = what, on = self[what] })
end

-- F2 = noclip (only does something for staff with admin mode on)
RegisterCommand("adminnoclip", function()
    if staffMode then
        ToggleSelf("noclip")
        Plus.Send("admin", "self", selfState())
    end
end, false)
RegisterKeyMapping("adminnoclip", "Admin noclip (staff)", "keyboard", "F2")

-- things that must run every frame / after respawn
Citizen.CreateThread(function()
    while true do
        if staffMode and (self.superjump or self.infammo or self.god or self.fastrun) then
            Wait(0)
            local ped = PlayerPedId()
            if self.superjump then SetSuperJumpThisFrame(PlayerId()) end
            if self.infammo then SetPedInfiniteAmmoClip(ped, true) end
            if self.god then SetEntityInvincible(ped, true) end
        else
            Wait(500)
        end
    end
end)

-- noclip movement (W/S forward/back, A/D strafe, Space/Ctrl up/down, Shift faster)
Citizen.CreateThread(function()
    while true do
        if self.noclip then
            Wait(0)
            local ped = PlayerPedId()
            local pos = GetEntityCoords(ped)
            local rot = GetGameplayCamRot(2)
            local rz, rx = math.rad(rot.z), math.rad(rot.x)
            local fwd = vector3(-math.sin(rz) * math.cos(rx), math.cos(rz) * math.cos(rx), math.sin(rx))
            local right = vector3(math.cos(rz), math.sin(rz), 0.0)
            local speed = IsControlPressed(0, 21) and 2.5 or 0.6
            local move = vector3(0.0, 0.0, 0.0)
            if IsControlPressed(0, 32) then move = move + fwd end
            if IsControlPressed(0, 33) then move = move - fwd end
            if IsControlPressed(0, 34) then move = move - right end
            if IsControlPressed(0, 35) then move = move + right end
            if IsControlPressed(0, 22) then move = move + vector3(0.0, 0.0, 1.0) end
            if IsControlPressed(0, 36) then move = move - vector3(0.0, 0.0, 1.0) end
            local np = pos + move * speed
            SetEntityCoordsNoOffset(ped, np.x, np.y, np.z, true, true, true)
            SetEntityHeading(ped, rot.z)
        else
            Wait(250)
        end
    end
end)

-- ---------- self heal / vehicle / weapons (sent by the server after the rank check) ----------
RegisterNetEvent("KOTH-Admin:Heal")
AddEventHandler("KOTH-Admin:Heal", function()
    local ped = PlayerPedId()
    SetEntityHealth(ped, GetEntityMaxHealth(ped))
    ClearPedBloodDamage(ped)
end)

RegisterNetEvent("KOTH-Admin:Vehicle")
AddEventHandler("KOTH-Admin:Vehicle", function(op)
    local ped = PlayerPedId()
    local veh = GetVehiclePedIsIn(ped, false)
    if veh == 0 then veh = GetVehiclePedIsIn(ped, true) end
    if veh == 0 or not DoesEntityExist(veh) then
        return TriggerEvent("KOTH-Plus:Notify", "Sit in a vehicle first.", "error")
    end
    NetworkRequestControlOfEntity(veh)
    if op == "fix" then
        SetVehicleFixed(veh)
        SetVehicleEngineHealth(veh, 1000.0)
        SetVehicleBodyHealth(veh, 1000.0)
        SetVehicleDirtLevel(veh, 0.0)
    elseif op == "clean" then
        SetVehicleDirtLevel(veh, 0.0)
    elseif op == "flip" then
        local r = GetEntityRotation(veh, 2)
        SetEntityRotation(veh, 0.0, 0.0, r.z, 2, true)
        SetVehicleOnGroundProperly(veh)
    elseif op == "tune" then
        SetVehicleModKit(veh, 0)
        for _, m in ipairs({ 11, 12, 13, 15, 16 }) do
            SetVehicleMod(veh, m, GetNumVehicleMods(veh, m) - 1, false)
        end
        ToggleVehicleMod(veh, 18, true)
    elseif op == "delete" then
        SetEntityAsMissionEntity(veh, true, true)
        DeleteEntity(veh)
    end
end)

RegisterNetEvent("KOTH-Admin:Weapon")
AddEventHandler("KOTH-Admin:Weapon", function(w)
    if not staffMode then return end
    local ped = PlayerPedId()
    if w == "AMMO" then
        local _, cur = GetCurrentPedWeapon(ped, true)
        if cur and cur ~= GetHashKey("WEAPON_UNARMED") then SetPedAmmo(ped, cur, 9999) end
    elseif w == "CLEAR" then
        RemoveAllPedWeapons(ped, true)
    else
        GiveWeaponToPed(ped, GetHashKey(w), 250, false, true)
    end
end)

-- ---------- actions received from the server ----------
RegisterNetEvent("KOTH-Admin:Teleport")
AddEventHandler("KOTH-Admin:Teleport", function(c)
    if not c then return end
    local ped = PlayerPedId()
    RequestCollisionAtCoord(c.x, c.y, c.z)
    SetEntityCoords(ped, c.x + 1.0, c.y + 1.0, c.z, false, false, false, false)
end)

RegisterNetEvent("KOTH-Admin:Freeze")
AddEventHandler("KOTH-Admin:Freeze", function()
    frozen = not frozen
    FreezeEntityPosition(PlayerPedId(), frozen)
    TriggerEvent("KOTH-Plus:Notify", frozen and "You were frozen by staff." or "You were unfrozen.", frozen and "error" or "info")
end)

RegisterNetEvent("KOTH-Admin:Slay")
AddEventHandler("KOTH-Admin:Slay", function()
    SetEntityHealth(PlayerPedId(), 0)
end)

function StopSpectate()
    local ped = PlayerPedId()
    NetworkSetInSpectatorMode(false, ped)
    if spectating and spectating.pos then
        SetEntityCoords(ped, spectating.pos.x, spectating.pos.y, spectating.pos.z, false, false, false, false)
    end
    FreezeEntityPosition(ped, false)
    SetEntityCollision(ped, true, true)
    SetEntityVisible(ped, not self.invisible and not self.noclip, false)
    spectating = nil
end

RegisterNetEvent("KOTH-Admin:Spectate")
AddEventHandler("KOTH-Admin:Spectate", function(target, coords)
    if spectating then return StopSpectate() end
    local ped = PlayerPedId()
    spectating = { target = target, pos = GetEntityCoords(ped) }
    SetEntityVisible(ped, false, false)
    SetEntityCollision(ped, false, false)
    FreezeEntityPosition(ped, true)
    SetEntityCoords(ped, coords.x, coords.y, coords.z - 15.0, false, false, false, false)
    Citizen.CreateThread(function()
        local tries = 0
        while tries < 40 do
            local p = GetPlayerFromServerId(target)
            if p ~= -1 and DoesEntityExist(GetPlayerPed(p)) then
                NetworkSetInSpectatorMode(true, GetPlayerPed(p))
                TriggerEvent("KOTH-Plus:Notify", "Spectating " .. GetPlayerName(p) .. " (press Spectate again to stop)", "info")
                return
            end
            tries = tries + 1
            Wait(100)
        end
        TriggerEvent("KOTH-Plus:Notify", "Player is too far away to spectate.", "error")
        StopSpectate()
    end)
end)
