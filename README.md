# Frontline Through History

A browser shooter set in famous battles. Single player works as soon as you
host `index.html`. Multiplayer needs a small relay server (included in `server/`).

## 1. Put the game on GitHub Pages

1. Create a new GitHub repository and upload everything in this folder
   (`index.html`, `server/`, `README.md`).
2. In the repository go to **Settings > Pages**, choose **Deploy from a branch**,
   pick the `main` branch and the `/ (root)` folder, then save.
3. After a minute your game is live at `https://YOUR-NAME.github.io/YOUR-REPO/`.

Single player (Endless and Waves) works now.

## 2. Run the multiplayer relay

GitHub Pages only serves static files, so multiplayer needs a server that
passes messages between players. The one in `server/server.js` is about
100 lines. Any host that runs Node 18+ works. Example on Render (free plan):

1. On render.com create a **New > Web Service** and connect your GitHub repo.
2. Set **Root Directory** to `server`, **Build Command** to `npm install`,
   **Start Command** to `npm start`, and pick the Free plan.
3. When it is deployed Render gives you an address like
   `https://frontline-relay.onrender.com`.
   Your WebSocket address is the same with `wss://` instead of `https://`:
   `wss://frontline-relay.onrender.com`

The free plan goes to sleep when nobody uses it. The first player may wait up
to a minute while it wakes up (the game waits up to 25 seconds, so try again
if the first attempt fails).

## 3. Tell the game where the server is

Open `index.html`, find this line near the multiplayer code and put your
address between the quotes:

    const RELAY_URL='wss://frontline-relay.onrender.com';

Commit the change. For a quick test without editing you can also open the game
with `?relay=wss://your-server` added to the address.

## Testing on your own computer

    cd server
    npm install
    npm start

Then open `index.html` with `?relay=ws://localhost:8080` added to the address
(for example through a local web server). Browsers allow `ws://localhost`
even from https pages, but any other server must use `wss://`.

## How multiplayer works

- Create a party: you get a 4 letter code. Friends enter it and press Join.
- The host presses Begin. Everyone votes for a battlefield, then picks a team.
- It is a team deathmatch, first team to 20 kills wins.

Anyone who knows a room code can join it, and each player's own browser decides
whether their shots hit, so it is meant for playing with friends.
