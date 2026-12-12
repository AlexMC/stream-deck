// The two decks the site shows, drawn by Rex Deck's and Print Deck's own renderers from made-up agents and a recorded
// X1C print (its serial and identifiers removed in Print Deck's fixtures), so no one's real panes or printers show up.
// Expects rex-deck, print-deck and pocket-deck next to this repo, with the renderers built into .preview/ (README.md).

import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const projects = resolve(fileURLToPath(import.meta.url), "../../..");
const from = (repo, path) => import(pathToFileURL(join(projects, repo, path)).href);
const rex = await from("rex-deck", ".preview/render.js");
const rexThemes = await from("rex-deck", ".preview/themes.js");
const print = await from("print-deck", ".preview/render.js");
const { parseState } = await from("print-deck", ".preview/bambu/state.js");

const svgUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

// ---- Rex Deck+: six agents, the Inbox and Actions.
const theme = rexThemes.themeNamed("catppuccin");
const logo = rex.logoMarkup(readFileSync(join(projects, "rex-deck/me.alexcarvalho.rexdeck.sdPlugin/imgs/rex_logo.svg"), "utf8"), "#959391");
const tally = [{ status: "blocked", count: 1 }, { status: "done", count: 1 }, { status: "working", count: 2 }];
const rexKeys = [
  [{ label: "site", slot: 0, status: "working", app: "omp", note: "Writing the page", selected: true, workingFrame: 5, workingMotion: "rainbow" }, "pin"],
  [{ label: "api", slot: 1, status: "done", app: "claude-code", note: "Tests pass" }, "pin"],
  [{ label: "infra", slot: 2, status: "blocked", app: "omp", note: "Approve deploy?" }, "pin"],
  [{ label: "INBOX", count: 3, status: "blocked", tally, waiting: { blocked: 1, error: 1, done: 1 } }, "inbox"],
  [{ label: "docs", slot: 3, status: "working", app: "codex", note: "Updating the guide", workingFrame: 2 }, "pin"],
  [{ label: "notes", slot: 4, status: "idle", app: "omp", note: "Weekly plan" }, "pin"],
  [{ label: "build", slot: 5, status: "error", app: "cargo", note: "exit 101" }, "pin"],
  [{ label: "PRESS START", context: "ACTIONS" }, "actions"]
].map(([view, kind]) => ({ svg: rex.keySvg(view, theme), glance: rex.keyGlance(view, kind) }));
const rexStrips = {
  home: { kind: "idle", logo, page: "Page 1", label: "site", status: "working", frame: 5 },
  inbox: { kind: "attention", heading: "NEEDS APPROVAL", status: "blocked", label: "infra", position: "1 / 3", focused: false, message: "Approve deploy?" }
};

// ---- Print Deck+: the recorded X1C mid-print and an A1 mini heating its bed, as in Print Deck's own preview.
const x1c = parseState(JSON.parse(readFileSync(join(projects, "print-deck/test/fixtures/x1c-printing.json"), "utf8")));
[x1c.trays[0].remain, x1c.trays[1].remain, x1c.trays[3].remain] = [62, 85, 14];
const plate = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M10 72 50 56 90 72 50 88Z" fill="#45475a"/><path d="M50 40 70 50 70 64 50 74 30 64 30 50Z" fill="#d9dde3"/><path d="M30 50 50 40 70 50 50 60Z" fill="#f4f5f7"/></svg>');
const lane = (player, name, state, eta, selected) => ({ player, name, stage: state.stage, step: state.step, percent: state.percent, eta, selected });
const a1 = parseState({
  print: {
    gcode_state: "RUNNING", stg_cur: 2, mc_percent: 0, mc_remaining_time: 123, layer_num: 0, total_layer_num: 96,
    subtask_name: "shelf_bracket", nozzle_temper: 140, nozzle_target_temper: 220, bed_temper: 48, bed_target_temper: 60
  }
});
const lanes = [
  lane(1, "A1 MINI", a1, "16:52 · 2H 3M", false),
  lane(2, "X1C", x1c, "15:20 · 49M", true)
];
const printKeys = [
  ...lanes.map((view) => ({ kind: "printer", view: { ...view, flash: false, needsYou: false, seen: false, frame: 0, image: plate, filament: "#d9dde3" } })),
  { kind: "job", view: { job: x1c.job, plate: x1c.plate, image: plate, layer: x1c.layer, layers: x1c.layers, stage: x1c.stage, filament: "#d9dde3" } },
  { kind: "count", view: { label: "ALERTS", count: 0, detail: "ALL CLEAR", tone: "#7f849c", flash: false, level: "idle" } },
  ...x1c.trays.slice(0, 4).map((tray) => ({ kind: "tray", view: { tray, slot: tray.slot, feeding: tray.active, offline: false, frame: 0 } }))
].map((key) => ({ svg: print.keySvg(key), glance: print.keyGlance(key) }));
const history = (low, high) => Array.from({ length: 40 }, (_, index) => Math.round(low + (high - low) * Math.min(1, index / 25) + Math.sin(index) * 1.5));
const printStrips = {
  home: {
    kind: "dash",
    lane: lanes[1],
    gauges: [
      { label: "NOZZLE", value: "245°", detail: "→ 245°", history: history(30, 245), tone: "#fab387" },
      { label: "BED", value: "70°", detail: "→ 70°", history: history(25, 70), tone: "#fab387" },
      { label: "CHAMBER", value: "41°", detail: "STD · LIGHT", history: history(28, 41), tone: "#a6e3a1" }
    ]
  },
  both: { kind: "scoreboard", lanes }
};

/** Each deck: its keys (picture and glance), its dials' names, and its strips by name, drawn a quarter at a time. */
export const decks = {
  rex: {
    title: "REX DECK",
    pages: 3,
    keys: rexKeys,
    dials: ["Page", "Inbox", "Recent", "Settings"],
    strips: rexStrips,
    region: (region, strip) => rex.stripRegionSvg(region, strip, theme),
    line: (strip) => rex.stripGlance(strip)
  },
  print: {
    title: "PRINT DECK",
    pages: 1,
    keys: printKeys,
    dials: ["Printer", "Nozzle", "Bed", "Speed"],
    strips: printStrips,
    region: (region, strip) => print.stripRegionSvg(region, strip),
    line: (strip) => print.stripGlance(strip)
  }
};

export { svgUrl };
