-- ============================================================
--  Daily challenges
--  3 challenges per day, the same for everyone (picked from the
--  date). Progress is tracked here on the server and saved in
--  MySQL table `player_challenges`. Rewards are paid automatically
--  when a challenge is completed (coins + XP).
--
--  Hooks (called from stats.lua / secret_server.lua):
--    ChallengeProgress(src, kind, amount)
--  kinds: kill, headshot, assist, capture, hill, streak, win, match, bounty
-- ============================================================

local POOL = {
    { id = "kills15",    kind = "kill",     goal = 15, label = "Get 15 kills",                 icon = "fa-crosshairs",       coins = 150, xp = 1500 },
    { id = "kills30",    kind = "kill",     goal = 30, label = "Get 30 kills",                 icon = "fa-crosshairs",       coins = 300, xp = 3000 },
    { id = "hs5",        kind = "headshot", goal = 5,  label = "Get 5 headshot kills",         icon = "fa-bullseye",         coins = 200, xp = 2000 },
    { id = "hs12",       kind = "headshot", goal = 12, label = "Get 12 headshot kills",        icon = "fa-bullseye",         coins = 350, xp = 3500 },
    { id = "assist8",    kind = "assist",   goal = 8,  label = "Get 8 assists",                icon = "fa-hands-helping",    coins = 150, xp = 1500 },
    { id = "cap3",       kind = "capture",  goal = 3,  label = "Hold the hill for your team 3 times", icon = "fa-flag",       coins = 200, xp = 2000 },
    { id = "hill5",      kind = "hill",     goal = 5,  label = "Spend 5 minutes on the hill",  icon = "fa-mountain",         coins = 200, xp = 2000 },
    { id = "streak5",    kind = "streak",   goal = 5,  label = "Get a 5 kill streak",          icon = "fa-fire",             coins = 250, xp = 2500 },
    { id = "streak8",    kind = "streak",   goal = 8,  label = "Get an 8 kill streak",         icon = "fa-fire",             coins = 400, xp = 4000 },
    { id = "win1",       kind = "win",      goal = 1,  label = "Win a match",                  icon = "fa-trophy",           coins = 300, xp = 3000 },
    { id = "match2",     kind = "match",    goal = 2,  label = "Play 2 full matches",          icon = "fa-gamepad",          coins = 150, xp = 1500 },
    { id = "bounty1",    kind = "bounty",   goal = 1,  label = "Claim a bounty",               icon = "fa-skull-crossbones", coins = 250, xp = 2500 },
}
local PER_DAY = 3

local C = {}              -- [src] = { license, day, prog = {[id]=n}, done = {[id]=true} }
local today, todayList    -- current day string and its 3 challenges

local function dayKey() return os.date("%Y-%m-%d") end

-- same 3 challenges for everyone on a given day, max one per kind
local function pickFor(day)
    local seed = tonumber((day:gsub("-", ""))) or 0
    local function rnd(n) seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n + 1 end
    local list, kinds, tries = {}, {}, 0
    while #list < PER_DAY and tries < 200 do
        tries = tries + 1
        local c = POOL[rnd(#POOL)]
        if not kinds[c.kind] then kinds[c.kind] = true; list[#list + 1] = c end
    end
    return list
end

local function current()
    local d = dayKey()
    if d ~= today then today = d; todayList = pickFor(d) end
    return today, todayList
end

Citizen.CreateThread(function()
    while not MySQL do Wait(100) end
    MySQL.Async.execute([[CREATE TABLE IF NOT EXISTS `player_challenges` (
        `license` varchar(64) NOT NULL,
        `day` varchar(10) NOT NULL,
        `progress` text,
        PRIMARY KEY (`license`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4]], {})
end)

local function save(src)
    local c = C[src]
    if not c then return end
    MySQL.Async.execute('INSERT INTO player_challenges (license, day, progress) VALUES (@l, @d, @p) ON DUPLICATE KEY UPDATE day = VALUES(day), progress = VALUES(progress)',
        { ['@l'] = c.license, ['@d'] = c.day, ['@p'] = json.encode({ prog = c.prog, done = c.done }) })
end

local function payload(src)
    local c = C[src]
    local day, list = current()
    local out = {}
    for _, ch in ipairs(list) do
        out[#out + 1] = {
            id = ch.id, label = ch.label, icon = ch.icon, goal = ch.goal, coins = ch.coins, xp = ch.xp,
            progress = c and math.min(ch.goal, c.prog[ch.id] or 0) or 0,
            done = c and c.done[ch.id] or false,
        }
    end
    -- seconds until midnight (server time) for the reset timer
    local t = os.date("*t")
    local left = (23 - t.hour) * 3600 + (59 - t.min) * 60 + (60 - t.sec)
    return { list = out, reset = left, day = day }
end

local function sendState(src)
    TriggerClientEvent("KOTH-Plus:Challenges", src, payload(src))
end

-- new day: progress starts again
local function freshIfNewDay(c)
    local day = current()
    if c.day ~= day then c.day = day; c.prog = {}; c.done = {} end
end

local function load(src)
    local license = GetIdentifierFromId and GetIdentifierFromId(src)
    if not license then return end
    C[src] = { license = license, day = current(), prog = {}, done = {} }
    MySQL.Async.fetchAll('SELECT day, progress FROM player_challenges WHERE license = @l', { ['@l'] = license }, function(r)
        local c = C[src]
        if not c then return end
        local row = r and r[1]
        if row and row.day == current() then
            local ok, data = pcall(json.decode, row.progress or "{}")
            if ok and type(data) == "table" then
                c.prog = data.prog or {}
                c.done = data.done or {}
            end
        end
        sendState(src)
    end)
end

RegisterNetEvent("KOTH-Plus:Ready")
AddEventHandler("KOTH-Plus:Ready", function()
    local src = source
    if not C[src] then load(src) else sendState(src) end
end)

RegisterNetEvent("KOTH-Plus:GetChallenges")
AddEventHandler("KOTH-Plus:GetChallenges", function()
    local src = source
    local c = C[src]
    if c then freshIfNewDay(c) end
    TriggerClientEvent("KOTH-Plus:Challenges", src, payload(src), true)
end)

AddEventHandler("playerDropped", function()
    local src = source
    if C[src] then save(src) end
    C[src] = nil
end)

function ChallengeProgress(src, kind, amount)
    src = tonumber(src)
    local c = src and C[src]
    if not c then return end
    freshIfNewDay(c)
    local _, list = current()
    local changed = false
    for _, ch in ipairs(list) do
        if ch.kind == kind and not c.done[ch.id] then
            local before = c.prog[ch.id] or 0
            -- "streak" stores the best value instead of adding up
            local now = kind == "streak" and math.max(before, amount or 0) or before + (amount or 1)
            if now ~= before then
                c.prog[ch.id] = now
                changed = true
                if now >= ch.goal then
                    c.done[ch.id] = true
                    if AddCoins then AddCoins(src, ch.coins) end
                    if AddXpServer then AddXpServer(src, ch.xp, true) end
                    TriggerClientEvent("KOTH-Plus:ChallengeDone", src, { label = ch.label, icon = ch.icon, coins = ch.coins, xp = ch.xp })
                    TriggerEvent("SendLogs", ("%s completed the daily challenge \"%s\""):format(GetPlayerName(src) or src, ch.label), "rent")
                end
            end
        end
    end
    if changed then
        sendState(src)
        save(src)
    end
end

-- save everyone every 5 minutes (progress is also saved on every change)
Citizen.CreateThread(function()
    while true do
        Wait(300000)
        for src in pairs(C) do save(src) end
    end
end)

AddEventHandler("onResourceStart", function(res)
    if res ~= GetCurrentResourceName() then return end
    Citizen.SetTimeout(3500, function()
        for _, id in ipairs(GetPlayers()) do load(tonumber(id)) end
    end)
end)
