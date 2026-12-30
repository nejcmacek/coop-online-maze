# Coop Online Maze

A multiplayer maze minigame for DnD sessions. One person hosts, everyone else joins from their own browser, and then it's a race to the finish with WASD, arrow keys, or a joystick on touch screens. You only see what's in your line of sight.

## Playing

Needs [Bun](https://bun.sh) and Node.js.

```bash
bun install
bun run play
```

This builds the app and serves it on port 3000 (set `PORT` to change it).

1. Open <http://localhost:3000>, choose **Host game**, and pick a maze.
2. Share the link from the lobby. Others need to be in the same network, or go through a tunnel to this computer.
3. Press **Start game**.

By default the host watches the whole maze, with an option in the lobby to play along. The lobby also has the speed and fog settings.

A reload or a lost connection doesn't cost anyone their place. Games are kept in the server's memory though, so stopping the server ends them.

## Making mazes

Choose **Level editor** and load a map image, by URL or from your computer. Align the grid with the map, draw the walls, and set the start and the finish. Levels are stored in your browser, or can be downloaded as a file.

## Development

| Command | |
|---|---|
| `bun run dev` | development server; changes in `server/` need a restart |
| `bun run test` | tests of the game's rules |
| `bun run typecheck` | |
| `bun run lint` | |

How it works:

- `server/` runs Next.js together with a WebSocket server. `Game.ts` holds the rules: on every tick, each pawn moves by at most one cell, all at the same time. Clients only send which keys are held.
- `src/modules/game/` is shared by the server and the browser: the grid, line of sight, and the messages between the two.
- `src/app/play/GameRenderer.ts` draws the game. The line of sight is ray-traced from the pawn (`visibility.ts`), then its outline is widened to reveal a third of the walls, and blurred.
- The whole maze is sent to everyone and hidden in the browser, so the fog isn't protection against cheating.
