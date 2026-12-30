import { createServer } from "node:http";
import next from "next";
import { socketPath } from "@/modules/game/protocol";
import { GameServer, getNetworkUrls } from "./GameServer";

const isDev = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3000);

const httpServer = createServer();
// Next.js adds its own "upgrade" listener for hot reload, and leaves other paths alone
const app = next({ dev: isDev, turbopack: isDev, port, httpServer });
const handleRequest = app.getRequestHandler();
const gameServer = new GameServer(port);

httpServer.on("request", (request, response) => {
  handleRequest(request, response);
});
httpServer.on("upgrade", (request, socket, head) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost");
  if (pathname === socketPath) gameServer.handleUpgrade(request, socket, head);
});
httpServer.on("error", (error) => {
  console.error(error.message);
  process.exit(1);
});

app.prepare().then(() => {
  httpServer.listen(port, () => {
    console.log("\n  Coop Online Maze is running:");
    for (const url of [`http://localhost:${port}`, ...getNetworkUrls(port)]) {
      console.log(`  - ${url}`);
    }
    console.log();
  });
});
