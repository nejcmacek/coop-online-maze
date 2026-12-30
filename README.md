# Coop Online Maze

A real-time multiplayer maze game. Play at https://online-maze.onrender.com/.

Host and invite your friends, or join yourself. Use WASD keys, a controller, or the gamepad on mobile to race to the finish!

## Getting started locally

Needs [Bun](https://bun.sh) and Node.js.

```bash
bun install
bun run play
```

This builds the app and serves it on port 3000 (set `PORT` to change it).

## Development

| Command             |                                                         |
| ------------------- | ------------------------------------------------------- |
| `bun run dev`       | development server; changes in `server/` need a restart |
| `bun run test`      | tests of the game's rules                               |
| `bun run typecheck` |                                                         |
| `bun run lint`      |                                                         |

How it works:

- `server/` runs Next.js together with a WebSocket server. `Game.ts` holds the rules: a pawn that stands still moves right away, and then rests for one tick before it can move again. Nobody gets faster by pressing keys quickly, and holding one is just as fast. Clients only send which keys are held.
- `src/modules/game/` is shared by the server and the browser: the grid, line of sight, and the messages between the two.
- `src/app/play/GameRenderer.ts` draws the game. The line of sight is ray-traced from the pawn (`visibility.ts`), then its outline is widened to reveal a third of the walls, and blurred.
- The whole maze is sent to everyone and hidden in the browser, so the fog isn't protection against cheating.
