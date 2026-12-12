// A stand-in for Pocket Deck's host, for the site's screenshots of Pocket Deck: it serves Pocket Deck's own panel
// (pocket-deck/build/ui, from `npm run build` there) and feeds it the two made-up decks in decks.mjs.
//
// Usage: node tools/demo-host.mjs [port]   then open http://localhost:<port>/

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join } from "node:path";

import { decks, projects, svgUrl } from "./decks.mjs";

const { WebSocketServer } = createRequire(join(projects, "pocket-deck/package.json"))("ws");

const views = Object.fromEntries(Object.entries(decks).map(([id, deck]) => [id, {
  keys: deck.keys.map(({ svg, glance }) => ({ image: svgUrl(svg), glance })),
  dials: deck.dials.map((name, region) => ({
    canvas: svgUrl(deck.region(region, deck.strips.home)),
    trigger: { rotate: name, push: name },
    present: true,
    // The strip's status line belongs to its first dial, as the plugins send it.
    ...(region === 0 ? { glance: deck.line(deck.strips.home) } : {})
  }))
}]));

const snapshot = (current) => ({
  active: true,
  profiles: Object.entries(decks).map(([id, deck]) => ({ id, title: deck.title, attention: id === "rex" && current !== "rex" })),
  current,
  keys: views[current].keys,
  dials: views[current].dials,
  attention: { count: 1, urgent: true },
  page: { index: 0, count: decks[current].pages }
});

const ui = join(projects, "pocket-deck/build/ui");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png" };
const server = createServer((request, response) => {
  const path = new URL(request.url ?? "/", "http://localhost").pathname;
  const file = join(ui, path === "/" ? "index.html" : path);
  try {
    if (!file.startsWith(ui)) throw new Error("outside the panel");
    const body = readFileSync(file);
    response.writeHead(200, { "Content-Type": types[extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
const sockets = new WebSocketServer({ server, path: "/ui" });
sockets.on("connection", (socket) => {
  let current = "rex";
  socket.send(JSON.stringify({ type: "snapshot", snapshot: snapshot(current) }));
  // The profile tabs work, so both decks can be shot; everything else the panel sends is ignored.
  socket.on("message", (data) => {
    const message = JSON.parse(String(data));
    if (message.type !== "profile" || !(message.id in decks)) return;
    current = message.id;
    socket.send(JSON.stringify({ type: "snapshot", snapshot: snapshot(current) }));
  });
});
const port = Number(process.argv[2] ?? 47880);
server.listen(port, "127.0.0.1", () => console.log(`demo host: http://localhost:${port}/`));
