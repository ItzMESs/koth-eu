-- ============================================================
--  KOTH map vote
--  * Starts automatically when any team reaches MAPVOTE_START points.
--  * Players open the vote UI with /mapvote (UI lives in koth-mapvote).
--  * Every map in Configzone.lua is votable.
--  * When the match ends (a team reaches 100) the vote closes and the
--    winning map is written to data/voteinfo.json; InitZone() in
--    server/pos.lua loads it on the next server start.
-- ============================================================

MAPVOTE_START = 80.0

local MapVote = {
    active = false,   -- voting is open
    closed = false,   -- match ended, result decided
    votes = {},       -- [serverId] = map index
    winner = nil,
}

local function mapList()
    local maps = {}
    for i, zone in ipairs(Config) do
        maps[#maps + 1] = { id = i, name = zone.name, votes = 0 }
    end
    for _, idx in pairs(MapVote.votes) do
        if maps[idx] then maps[idx].votes = maps[idx].votes + 1 end
    end
    return maps
end

local function totalVotes()
    local n = 0
    for _ in pairs(MapVote.votes) do n = n + 1 end
    return n
end

local function leadingTeam()
    local best
    for _, t in ipairs(Teams) do
        if not best or t.points > best.points then best = t end
    end
    return best
end

-- scores for the header (same as the HUD): points, players, players on the hill
local function teamScores()
    local out = {}
    for i = 1, 3 do
        local t = Teams[i]
        out[i] = { points = t and math.floor(t.points) or 0, count = t and (t.count or 0) or 0, zone = t and (t.active or 0) or 0 }
    end
    return out
end

local function payload(src)
    local lead = leadingTeam()
    return {
        maps = mapList(),
        total = totalVotes(),
        players = GetNumPlayerIndices(),
        current = GetZone and GetZone.name or nil,
        myVote = src and MapVote.votes[src] or nil,
        leadTeam = lead and lead.name or nil,
        leadPoints = lead and math.floor(lead.points) or 0,
        active = MapVote.active,
        closed = MapVote.closed,
        winner = MapVote.winner,
        teams = teamScores(),
        goal = 100,
    }
end

-- Map with the most votes (ties broken at random). nil when nobody voted.
local function currentWinner()
    local maps = mapList()
    local best, top = 0, {}
    for _, m in ipairs(maps) do
        if m.votes > best then
            best, top = m.votes, { m }
        elseif m.votes == best and best > 0 then
            top[#top + 1] = m
        end
    end
    if best == 0 then return nil end
    return top[math.random(1, #top)].name
end

local function saveResult(name)
    if name then
        SaveResourceFile(GetCurrentResourceName(), "data/voteinfo.json", json.encode({ map = name }), -1)
    end
end

local function broadcast()
    TriggerClientEvent("KOTH-MapVote:Update", -1, payload(nil))
end

local function chat(msg)
    TriggerClientEvent("chat:addMessage", -1, { args = { "^2MapVote", msg } })
end

-- ---------- Discord log ----------
-- Put the webhook in server.cfg (keeps it out of GitHub):
--     set koth_mapvote_webhook "https://discord.com/api/webhooks/..."
local function voteLog(embed)
    -- same path as every other log (server/logs.lua): channel "mapvote"
    local url = WebhookFor and WebhookFor("mapvote") or GetConvar("koth_mapvote_webhook", "")
    if not url or url == "" then return end
    embed.footer = { text = "MN KOTH · Map vote" }
    embed.timestamp = os.date("!%Y-%m-%dT%H:%M:%SZ")
    local payload = { username = "Map Vote", embeds = { embed } }
    if PostWebhook then return PostWebhook(url, payload) end
    PerformHttpRequest(url, function() end, "POST", json.encode(payload), { ["Content-Type"] = "application/json" })
end

local TEAM_LABEL = { "Red", "Blue", "Green" }
local function scoresLine()
    local t = {}
    for i, x in ipairs(Teams) do
        t[#t + 1] = ("%s **%d**"):format(TEAM_LABEL[i] or ("Team " .. i), math.floor(x.points or 0))
    end
    return table.concat(t, "  ·  ")
end

local VoterNames = {}   -- [serverId] = name, kept for the result log

local function startVote()
    if MapVote.active or MapVote.closed then return end
    MapVote.active = true
    print("^2[MapVote]^7 started")
    TriggerClientEvent("KOTH-MapVote:Started", -1)
    chat("A team reached " .. math.floor(MAPVOTE_START) .. " points! Type ^3/mapvote^7 to vote for the next map.")
    voteLog({
        title = "🗳️ Map vote started",
        color = 0x2f7de1,
        description = ("Current map: **%s**\nPlayers online: **%d**"):format(GetZone and GetZone.name or "?", GetNumPlayerIndices()),
        fields = { { name = "Score", value = scoresLine() } },
    })
end

-- reminder in chat for everyone who has not voted yet
local REMINDER_EVERY = 60000
Citizen.CreateThread(function()
    while true do
        Wait(REMINDER_EVERY)
        if MapVote.active then
            for _, id in ipairs(GetPlayers()) do
                id = tonumber(id)
                if not MapVote.votes[id] then
                    TriggerClientEvent("chat:addMessage", id, { args = { "^2MapVote", "You have not voted yet! Type ^3/mapvote^7 to choose the next map." } })
                end
            end
        end
    end
end)

function MapVoteGetWinner() return MapVote.winner end

-- Used by the admin panel.
function MapVoteStart() startVote() end

-- Called from server.lua when the match ends.
function MapVoteFinish()
    if MapVote.closed then return end
    MapVote.active = false
    MapVote.closed = true
    MapVote.winner = currentWinner()
    if not MapVote.winner then
        -- nobody voted: pick a random map now (not the current one) so it can be shown
        local pool = {}
        for _, zone in ipairs(Config) do
            if not (GetZone and zone.name == GetZone.name) then pool[#pool + 1] = zone.name end
        end
        if #pool > 0 then MapVote.winner = pool[math.random(1, #pool)] end
    end
    saveResult(MapVote.winner)
    print("^2[MapVote]^7 finished, next map: " .. tostring(MapVote.winner or "random"))
    TriggerClientEvent("KOTH-MapVote:Result", -1, MapVote.winner)
    broadcast()
    chat("Next map: ^3" .. (MapVote.winner or "random"))

    -- result log: votes per map + who voted
    local maps = mapList()
    table.sort(maps, function(a, b) return a.votes > b.votes end)
    local lines, total = {}, totalVotes()
    for _, m in ipairs(maps) do
        if m.votes > 0 then
            local who = {}
            for id, idx in pairs(MapVote.votes) do
                if idx == m.id then who[#who + 1] = VoterNames[id] or GetPlayerName(id) or ("#" .. id) end
            end
            lines[#lines + 1] = ("**%s** — %d vote%s\n%s"):format(m.name, m.votes, m.votes == 1 and "" or "s", table.concat(who, ", "))
        end
    end
    voteLog({
        title = "🏁 Next map: " .. (MapVote.winner or "random"),
        color = 0x42c62a,
        description = total > 0 and table.concat(lines, "\n\n"):sub(1, 3900) or "Nobody voted, a random map was picked.",
        fields = {
            { name = "Votes", value = ("%d of %d players"):format(total, GetNumPlayerIndices()), inline = true },
            { name = "Final score", value = scoresLine(), inline = true },
        },
    })
end

-- start check + live updates (leading team points)
Citizen.CreateThread(function()
    while true do
        Wait(2000)
        if not MapVote.active and not MapVote.closed then
            for _, t in ipairs(Teams) do
                if t.points >= MAPVOTE_START then
                    startVote()
                    break
                end
            end
        elseif MapVote.active then
            broadcast()
        end
    end
end)

RegisterCommand("mapvote", function(source)
    local src = source
    if src == 0 then
        print("[MapVote] active=" .. tostring(MapVote.active) .. " votes=" .. totalVotes())
        return
    end
    if not MapVote.active and not MapVote.closed then
        TriggerClientEvent("chat:addMessage", src, { args = { "^2MapVote", "Voting opens when a team reaches " .. math.floor(MAPVOTE_START) .. " points." } })
        return
    end
    TriggerClientEvent("KOTH-MapVote:Open", src, payload(src))
end, false)

RegisterNetEvent("KOTH-MapVote:Vote")
AddEventHandler("KOTH-MapVote:Vote", function(index)
    local src = source
    index = tonumber(index)
    if not MapVote.active or not index or not Config[index] then return end
    MapVote.votes[src] = index
    VoterNames[src] = GetPlayerName(src)
    TriggerClientEvent("KOTH-MapVote:Voted", src, index)
    broadcast()
end)

AddEventHandler("playerDropped", function()
    local src = source
    if MapVote.votes[src] then
        MapVote.votes[src] = nil
        if MapVote.active then broadcast() end
    end
end)

-- console helpers for testing
RegisterCommand("mapvote_start", function(source)
    if source == 0 then startVote() end
end, true)

RegisterCommand("mapvote_end", function(source)
    if source == 0 then MapVoteFinish() end
end, true)

-- console: test the Discord webhook without touching the match
RegisterCommand("mapvote_testlog", function(source)
    if source ~= 0 then return end
    local url = GetConvar("koth_mapvote_webhook", "")
    if url == "" then
        return print("^1[MapVote]^7 koth_mapvote_webhook is empty. Add  set koth_mapvote_webhook \"https://discord.com/api/webhooks/...\"  to server.cfg and restart.")
    end
    -- show the shape of the link (not the secret part) to catch typos / cut lines
    print(("[MapVote] link: %s...%s  (%d chars)"):format(url:sub(1, 40), url:sub(-4), #url))
    PerformHttpRequest(url, function(code, body, headers, err)
        if code == 204 or code == 200 then
            print("^2[MapVote]^7 webhook OK, check Discord.")
        elseif code == 0 then
            print("^1[MapVote]^7 could not reach Discord at all (HTTP 0): " .. tostring(err or body or "no details"))
            print("          -> firewall/antivirus blocking FXServer.exe, no internet, or the link is broken")
        else
            print("^1[MapVote]^7 webhook failed, HTTP " .. tostring(code) .. " " .. tostring(err or body or "") .. " (404 = webhook deleted or wrong link)")
        end
    end, "POST", json.encode({ username = "Map Vote", embeds = { {
        title = "✅ Webhook test", color = 0x42c62a,
        description = "Map vote logs will arrive in this channel.",
    } } }), { ["Content-Type"] = "application/json" })
end, true)
