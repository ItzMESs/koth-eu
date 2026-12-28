-- ============================================================
--  Automatic chat tips. One message every AUTO_MSG_EVERY seconds,
--  in order. Edit the list freely (^3 = yellow, ^7 = white).
-- ============================================================

AUTO_MSG_EVERY = 300   -- seconds (5 minutes)

local MESSAGES = {
    "Join our Discord: ^3discord.gg/mnnetwork^7 · news, events and giveaways",
    "See a cheater? Type ^3/report^7 and a staff member will check it",
    "Press ^3F7^7 for your stats, daily challenges and prestige",
    "Daily challenges reset every day at midnight · type ^3/daily^7 to see them",
    "Press ^3K^7 to choose your kill streaks, ^35^7 ^36^7 ^37^7 to use them · ^34^7 heals you",
    "Press ^3F6^7 for the cosmetics shop · coins come from kills and wins",
    "VIP gives ^3x1.5^7 money and XP · press ^3F5^7 for the VIP menu",
    "Stay on the hill to earn points for your team · first team to ^3100^7 wins",
    "Vote for the next map with ^3/mapvote^7 when a team reaches 80 points",
    "Team killing and spawn camping are not allowed · read the rules in the menu",
}

Citizen.CreateThread(function()
    local i = 0
    while true do
        Wait(AUTO_MSG_EVERY * 1000)
        if #GetPlayers() > 0 then
            i = i % #MESSAGES + 1
            TriggerClientEvent("chat:addMessage", -1, { args = { "ANNOUNCEMENT", MESSAGES[i] } })
        end
    end
end)
