# mf-word-game-20261204

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zenoniazed/mf-word-game-20261204/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Zenoniazed/mf-word-game-20261204/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**WordGraft** is an original offline browser word-chaining game built with zero external dependencies and zero network requests. Across 7 letterpress turns, slice 2 or 3 consecutive gold letters from your previous word and splice tiles from a 9-tile rack before and/or after that graft to stamp a fresh English word. Wrap tiles on **both sides** of your gold slice to trigger a **Sandwich Fuse** (`2x`–`4x` streak multiplier) and earn a **Red Wild Stamp** for the next turn.

## Run it

```sh
# Play locally in desktop Chrome via any static HTTP server:
python3 -m http.server 8080 -d game
# Open http://localhost:8080/

# Package the make.fun submission dossier (Node 22+):
MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=ae8ss133&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
