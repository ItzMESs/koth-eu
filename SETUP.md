# MN Network KOTH — server-iig computer deer asaah

Ene zaavar Windows computer deer zoriulagdsan. Neg udaa hiihed 20–30 minut orno.

## 1. Kheregtei programmuud

| Programm | Haanaas | Yund |
|---|---|---|
| **FXServer** (FiveM server) | https://runtime.fivem.net/artifacts/fivem/build_server_windows/master/ — "LATEST RECOMMENDED" | Server ooroo |
| **XAMPP** (MySQL / MariaDB) | https://www.apachefriends.org | Toglogchdyn mongo, level, stat hadgalakh |
| **GTA V + FiveM** | https://fivem.net | Ooroo orj toglokh |

## 2. Failuudyg bairluulah

1. `C:\FXServer\server\` khavtas uusgeed, tatsan FXServer-iin `server.zip`-iig tend zadlana (`FXServer.exe` tend baikh yostoi).
2. Ene repo-g tatna: GitHub deer **Code → Download ZIP**, esvel `git clone`.
3. Zadalsan repo-g `C:\FXServer\koth\` khavtas ruu khiine. Dotor n' `server.cfg`, `resources`, `start.bat` baina.

```
C:\FXServer\
├── server\        <- FXServer.exe
└── koth\          <- server.cfg, resources\, start.bat, koth_fr.sql
```

## 3. Database (MySQL)

1. XAMPP Control Panel-iig neegeed **MySQL → Start** darna.
2. Browser deer http://localhost/phpmyadmin neegne (Apache-g bas Start darsan baikh).
3. Deed taliin **Import** tab → `koth_fr.sql` failiig songood **Go** darna.
   `koth_fr` database ooroo uusne.
4. Busad khusnegtuud (stat, daily challenge, cosmetics, report) server anh asakhad ooroo uusne.

MySQL-d nuuts ug tavisan bol `server.cfg` dotor `password=` gesnii ard bichne.

## 4. License key (zaaval)

1. https://portal.cfx.re ruu Cfx.re account-aar orno.
2. **Server Keys → Generate** darna, IP-d `127.0.0.1` (esvel server-iin IP).
3. Gargasan key-ee `server.cfg` dotor:
   ```
   sv_licenseKey "PUT_YOUR_LICENSE_KEY_HERE"
   ```
   gesen moriig olood, key-eeree solino.

## 5. Asaakh

`koth\start.bat`-iig davkhar darna. (FXServer oor khavtast baigaa bol `start.bat`-iig Notepad-aar neegeed `FXSERVER=` moriig zasna.)

Konsold `Started resource koth-main` … `koth-plus` gej garch, aldaa garakhgui bol bolson.
FiveM → **F8** → `connect localhost` gej bichij orno.

Match duusakhad server ooroo untraad, `start.bat` dakhin asaana (daraagiin map-aar).
txAdmin ashiglaj baigaa bol `start.bat` kheregui, txAdmin ooroo dakhin asaana.

## 6. Admin bolokh

1. Server asaagaad tand orno.
2. Server-iin konsold `status` gej bichne → ooriin `license:xxxx` moriig huulna.
3. `server.cfg`-iin hamgiin dood khesegt:
   ```
   #add_ace identifier.license:PUT_YOUR_LICENSE_HERE koth.founder allow
   ```
   gesen moriin `#`-iig ustgaad license-ee bichne.
4. Server-iig dakhin asaana. Togloom dotor **F11** = admin panel.

## 7. Tovchnuud

| Tovch | Yu khiikh |
|---|---|
| F5 | VIP menu |
| F6 | Cosmetics shop |
| F7 | Stats, daily challenges, prestige (`/daily`) |
| F11 | Admin panel (staff) |
| K | Killstreak songokh |
| 4 | Heal |
| 5 / 6 / 7 | Killstreak ashiglakh |
| TAB | Leaderboard |
| `/mapvote` | Daraagiin map-iin sanal (80 onoonoos) |
| `/report` | Toglogch report khiikh |

## Aldaa garval

| Konsold garsan | Shiidel |
|---|---|
| `License key ... invalid` / server asahgui | 4-r alkham: license key |
| `[MySQL] ... ECONNREFUSED` / `Access denied` | XAMPP-d MySQL asaasan uu, `server.cfg`-iin `password=` zuv uu |
| `Table 'koth_fr.player' doesn't exist` | 3-r alkham: `koth_fr.sql` import |
| Admin panel neegdekhgui | 6-r alkham, license zuv huulsan uu |
