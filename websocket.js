import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { createServer } from "node:http";
import next from "next";
import { WebSocketServer, WebSocket } from "ws";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "localhost";
const port = Number(process.env.PORT) || 3000;

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = createServer(async (req, res) => {
    try {
      await handle(req, res);
    } catch (err) {
      console.error("Error manejando petición HTTP:", err);
      res.statusCode = 500;
      res.end("Error interno del servidor");
    }
  });

  const wss = new WebSocketServer({ noServer: true });

  function broadcast(payload) {
    const mensaje = JSON.stringify(payload);
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(mensaje);
      }
    }
  }

  // Exponer broadcast globalmente para que las rutas /API/* puedan emitir eventos
  globalThis.__cmsWsBroadcast = broadcast;

  server.on("upgrade", (req, socket, head) => {
    try {
      const { pathname } = new URL(
        req.url || "/",
        `http://${req.headers.host || `${hostname}:${port}`}`,
      );
      if (pathname === "/ws") {
        wss.handleUpgrade(req, socket, head, (ws) => {
          wss.emit("connection", ws, req);
        });
      }
    } catch (err) {
      console.error("Error en upgrade WebSocket:", err);
      socket.destroy();
    }
  });

  server.listen(port, () => {
    console.log(`> Servidor listo en http://${hostname}:${port}`);
    console.log(`> WebSocket escuchando en ws://${hostname}:${port}/ws`);
  });
});
