# tailwind-flight-1219-v2

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/rapid-falcon-16-9117/tailwind-flight-1219-v2/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/rapid-falcon-16-9117/tailwind-flight-1219-v2/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

**TAILWIND — the wind picks your line.** A coastal mail-plane game where the
air itself is the opponent: thread the numbered rings, ride the gust zones
instead of fighting them, and put the mail down gently for a grade S–D
landing. 6 routes, 72 numbered rings, 12 gust zones, 24 named landmarks,
18 medals, and a daily wind seed so every pilot flies the same sky today.
Lit altitude/speed/heading dials, a wind arrow that shows the gust bending
your line, and a route-map inset keep the whole sortie readable at a glance.

## Run it

Serve the `game/` folder with any static file server and open it in a desktop
browser (no network, no build step):

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000
```

Pick a route with keys 1–6 or a click, Enter to fly. Arrow keys / WASD bank
and pitch, Shift/Ctrl work the throttle, the mouse steers, P pauses, R
restarts. `node main.ts` hands the game in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

<sub>Entered on [make.fun](https://make.fun/?ref=9fhtyn8n&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
