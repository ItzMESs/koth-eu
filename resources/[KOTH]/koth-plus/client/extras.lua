-- Hitmarker, level up screen and daily challenges (client side)

-- ---------------- hitmarker ----------------
-- small X on the crosshair when you hit a player.
-- white = body hit, red = headshot, big = kill
local HEAD_BONE = 31086

AddEventHandler("gameEventTriggered", function(name, args)
    if name ~= "CEventNetworkEntityDamage" then return end
    local victim, attacker = args[1], args[2]
    local me = PlayerPedId()
    if attacker ~= me or victim == me or not DoesEntityExist(victim) then return end
    if not IsEntityAPed(victim) or not IsPedAPlayer(victim) then return end

    local fatal = args[6] == 1 or IsEntityDead(victim)
    local _, bone = GetPedLastDamageBone(victim)
    local head = bone == HEAD_BONE

    Plus.Send("hit", "show", { kill = fatal, head = head })
    if fatal then
        PlaySoundFrontend(-1, "CONFIRM_BEEP", "HUD_MINI_GAME_SOUNDSET", true)
    end
end)

-- ---------------- level up ----------------
-- same formula as koth-hud
local function levelFromExp(exp)
    return math.floor((595 + (math.sqrt(5) * math.sqrt((584 * exp) + 4500))) / 730)
end

local knownLevel = nil

RegisterNetEvent("KOTH-MAIN:UpdatePlayerHUD")
AddEventHandler("KOTH-MAIN:UpdatePlayerHUD", function(data)
    for _, v in pairs(data or {}) do
        local exp = tonumber(v.exp)
        if exp then
            local lvl = levelFromExp(exp)
            if knownLevel and lvl > knownLevel then
                TriggerServerEvent("KOTH-Plus:LevelUp", lvl)
            end
            knownLevel = lvl   -- also follows prestige (level goes down)
        end
    end
end)

RegisterNetEvent("KOTH-Plus:LevelUnlocks")
AddEventHandler("KOTH-Plus:LevelUnlocks", function(level, unlocks)
    Plus.Send("levelup", "show", { level = level, unlocks = unlocks or {} })
    PlaySoundFrontend(-1, "RANK_UP", "HUD_AWARDS", true)
end)

-- ---------------- daily challenges ----------------
RegisterNetEvent("KOTH-Plus:Challenges")
AddEventHandler("KOTH-Plus:Challenges", function(data)
    Plus.Send("daily", "state", data)
end)

RegisterNetEvent("KOTH-Plus:ChallengeDone")
AddEventHandler("KOTH-Plus:ChallengeDone", function(c)
    Plus.Send("daily", "done", c)
    PlaySoundFrontend(-1, "CHALLENGE_UNLOCKED", "HUD_AWARDS", true)
end)
