-- RC-XD killstreak (key 5 by default) and the admin vehicle spawner.
-- Vehicles are made here because koth-main holds the anti-cheat vehicle
-- tag (Pass["veh"]); a vehicle without it is deleted by the anti-cheat.

RcDriving = false            -- read by the anti-cheat (client/AC/cl_ac.lua)

local RC_MODEL = "rcbandito"
local RC_FALLBACK = "faggio"
local RC_TIME = 30000        -- auto detonate after 30 seconds

local function loadModel(name)
    local hash = GetHashKey(name)
    if not IsModelInCdimage(hash) then return nil end
    RequestModel(hash)
    local t = GetGameTimer() + 5000
    while not HasModelLoaded(hash) and GetGameTimer() < t do Wait(10) end
    return HasModelLoaded(hash) and hash or nil
end

local function tagVehicle(veh)
    if Pass and Pass["veh"] then DecorSetBool(veh, Pass["veh"], true) end
end

-- ---------- admin: spawn vehicle (server checks the rank first) ----------
RegisterNetEvent("KOTH-Admin:SpawnVehicle")
AddEventHandler("KOTH-Admin:SpawnVehicle", function(model)
    if not staffService then return end
    local hash = loadModel(model)
    if not hash or not IsModelAVehicle(hash) then
        TriggerEvent("KOTH-Plus:Notify", "Unknown vehicle model: " .. tostring(model), "error")
        return
    end
    local ped = PlayerPedId()
    local old = GetVehiclePedIsIn(ped, false)
    if old ~= 0 then DeleteEntity(old) end
    local c = GetEntityCoords(ped)
    local veh = CreateVehicle(hash, c.x, c.y, c.z + 0.5, GetEntityHeading(ped), true, true)
    tagVehicle(veh)
    SetVehicleOnGroundProperly(veh)
    TaskWarpPedIntoVehicle(ped, veh, -1)
    SetModelAsNoLongerNeeded(hash)
end)

-- ---------- RC-XD ----------
local function detonate(veh, ped, back)
    local pos = GetEntityCoords(veh)
    ClearPedTasksImmediately(ped)
    SetEntityCoords(ped, back.x, back.y, back.z - 0.9, false, false, false, false)
    SetEntityHeading(ped, back.w)
    SetEntityVisible(ped, true, false)
    FreezeEntityPosition(ped, false)
    if DoesEntityExist(veh) and not IsEntityDead(veh) then
        AddOwnedExplosion(ped, pos.x, pos.y, pos.z, 4, 1.4, true, false, 1.0)   -- rocket sized blast, kills go to you
    end
    Wait(300)
    SetEntityInvincible(ped, false)
    if DoesEntityExist(veh) then
        SetEntityAsMissionEntity(veh, true, true)
        DeleteEntity(veh)
    end
    RcDriving = false
end

AddEventHandler("KOTH-Killstreak:RCXD", function()
    if RcDriving then return end
    local ped = PlayerPedId()
    if IsEntityDead(ped) or IsPedInAnyVehicle(ped, false) then
        TriggerEvent("KOTH-Plus:Notify", "Get out of your vehicle to use the RC-XD.", "error")
        return
    end
    local hash = loadModel(RC_MODEL) or loadModel(RC_FALLBACK)
    if not hash then return end

    local c, h = GetEntityCoords(ped), GetEntityHeading(ped)
    local back = vector4(c.x, c.y, c.z, h)
    local spot = GetOffsetFromEntityInWorldCoords(ped, 0.0, 2.5, 0.0)
    local veh = CreateVehicle(hash, spot.x, spot.y, spot.z, h, true, true)
    tagVehicle(veh)
    SetVehicleOnGroundProperly(veh)
    SetModelAsNoLongerNeeded(hash)

    RcDriving = true
    SetEntityInvincible(ped, true)
    SetEntityVisible(ped, false, false)
    TaskWarpPedIntoVehicle(ped, veh, -1)

    Citizen.CreateThread(function()
        local stopAt = GetGameTimer() + RC_TIME
        while true do
            Wait(0)
            DisableControlAction(0, 75, true)     -- exit vehicle
            DisableControlAction(0, 24, true)     -- attack (used to detonate)
            DisableControlAction(0, 69, true)
            DisableControlAction(0, 92, true)
            local left = math.max(0, math.ceil((stopAt - GetGameTimer()) / 1000))
            BeginTextCommandPrint("STRING")
            AddTextComponentSubstringPlayerName(("~r~RC-XD~s~  ~INPUT_ATTACK~ / ~INPUT_CONTEXT~ detonate  ·  %ds"):format(left))
            EndTextCommandPrint(1, true)

            local ped2 = PlayerPedId()
            if IsDisabledControlJustPressed(0, 24) or IsControlJustPressed(0, 38) or GetGameTimer() >= stopAt
                or not DoesEntityExist(veh) or IsEntityDead(veh) or GetVehicleEngineHealth(veh) <= 0.0
                or GetVehiclePedIsIn(ped2, false) ~= veh then
                detonate(veh, ped2, back)
                return
            end
        end
    end)
end)

-- safety: never leave the flag on (e.g. resource restarted mid-drive)
AddEventHandler("onResourceStop", function(res)
    if res == GetCurrentResourceName() and RcDriving then
        local ped = PlayerPedId()
        SetEntityVisible(ped, true, false)
        SetEntityInvincible(ped, false)
    end
end)
