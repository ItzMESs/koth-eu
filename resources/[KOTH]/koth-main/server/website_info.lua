-- ============================================================
--  Live match info for the website (website/ folder).
--
--  1) Server list vars: the website reads them from the FiveM server
--     list (servers-frontend.fivem.net), which works on https sites.
--     They update every 30s; the server list itself can lag a minute.
--  2) HTTP: http://<ip>:30120/koth-main/status  (JSON, CORS open)
--     for a website served over plain http or for your own tools.
-- ============================================================

local function snapshot()
    local t = Teams or {}
    local function team(i)
        local x = t[i] or {}
        return { players = x.count or 0, points = math.floor(x.points or 0) }
    end
    return {
        map = (GetZone and GetZone.name) or "",
        players = #GetPlayers(),
        max = GetConvarInt("sv_maxclients", 48),
        red = team(1), blue = team(2), green = team(3),
    }
end

Citizen.CreateThread(function()
    while true do
        local s = snapshot()
        SetConvarServerInfo("koth_map", s.map)
        -- "red points/players, blue ..., green ..." e.g. "63/20,87/19,71/20"
        SetConvarServerInfo("koth_teams", ("%d/%d,%d/%d,%d/%d"):format(
            s.red.points, s.red.players, s.blue.points, s.blue.players, s.green.points, s.green.players))
        Wait(30000)
    end
end)

SetHttpHandler(function(req, res)
    if req.path == "/status" or req.path == "/status/" then
        res.writeHead(200, {
            ["Content-Type"] = "application/json",
            ["Access-Control-Allow-Origin"] = "*",
            ["Cache-Control"] = "no-store",
        })
        res.send(json.encode(snapshot()))
        return
    end
    res.writeHead(404)
    res.send("not found")
end)
