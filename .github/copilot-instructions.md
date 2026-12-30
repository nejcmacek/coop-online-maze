# Copilot instructions for coop-online-maze

Purpose: enable AI agents to contribute quickly and safely by documenting the real patterns used in this repo today.

## Quick facts

- Stack: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Biome for lint/format.
- Scripts (package.json): `dev`/`start` run `server/index.ts` (Next.js plus the game's WebSocket server), `test` runs the unit tests; `lint` = `biome check`; `format` = `biome format --write`.
- Path alias: `@/*` -> `src/*` (tsconfig). Prefer `import Button from "@/components/Button"`.
- The game server decides everything (`server/Game.ts`), clients only send which directions they hold. Games live in memory.

## Repo map you'll touch most

- `src/app/layout.tsx` global shell (Geist fonts via `next/font`, theme CSS vars, metadata).
- `src/app/page.tsx` home screen and panel navigation state machine.
- `src/modules/game/` rules shared by server and client: grid, line of sight, ranking, and the message types (`protocol.ts`).
- `src/modules/game-client/` the connection with the server; use `useGame()` for state and `useGameClient()` for actions.
- `src/app/play/` the game screen; `GameRenderer.ts` draws it on a canvas.
- Primitives in `src/components/`: `Button` (variants: primary/secondary/ghost; sizes: sm/md/lg), `TextField` (uses `useId`, labeled), `FileUpload` (hidden input, `onFileSelected`), `ColorPicker` (vivid palette + `<input type="color">`).

## Styling and patterns

- Tailwind v4 only; theme via CSS vars `--background`/`--foreground` (`app/globals.css` with `@theme inline`).
- Reuse components in `/src/components` instead of making bespoke ones.

## Workflows

- Dev: `bun dev` (or `npm run dev`/`pnpm dev`/`yarn dev`). Build: `bun run build`. Lint/Format: `bun run lint` and `bun run format`.

## Adding features (examples)

- New primitive: add `src/components/Name.tsx`, export default, accept standard HTML props where possible; import with `@/components/Name`.
- If you introduce real routes, follow App Router under `src/app/<segment>/page.tsx` and keep styling consistent with existing panels.

## Integration points

- Fonts/theme from `layout.tsx` and `globals.css`; PostCSS uses `@tailwindcss/postcss` via `postcss.config.mjs`.

## Guardrails

- Keep TS strict happy; avoid `any` unless required.
- Maintain a11y: labels/aria like in `TextField`, `ColorPicker`, `FileUpload`.
- A new message goes into `ClientMessageSchema` or `ServerMessage` in `protocol.ts` first, both sides are typed against it.

## Code instructions:

- Always use `useState` with separate import, instead of `React.useState`. Same for other hooks and types.
- Don't export default components, unless this is required by Next.js. Always prefer named exports.
- If importing only types, use `import type` rather than just a normal `import`.
- Omit `import * as React from "react";` statements.
- Write code well-formatted according to Biome rules, but don't enforce it, and don't run `bun run format`.
- When adding UI labels also add `select-none` class to prevent text selection, unless text was specifically meant to be selectable.
- Prefer `is` prefix for boolean props, e.g. `isOpen`, `isDisabled`, `isActive`, etc.
- Use `classNames([...])` utility for conditional classes, not template strings.
- Prefer using `lodash` utilities (e.g. `clamp`, `debounce`, etc.) over writing your own.
- When writing component props interface, always export the interface.
- Avoid `space-y-123` and `space-x-123` classes, prefer `gap-123` with flexes instead.
- Avoid setting padding and margins, prefer flex gap instead, where possible, even if it results in more nested divs.
- Handlers within functional components should be declared with arrow functions, e.g. `const handleClick = () => { ... }`, unless a reference to `this` is needed.
- Functional components should be declared with `const ComponentName: React.FC<ComponentProps> = (props) => { ... }` instead of using `function`.
