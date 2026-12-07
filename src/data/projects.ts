import type { ImageMetadata } from "astro";
import { github, liveUrl } from "./site";
import { formatRepo } from "./format";
import { statsFor } from "./stats";

export type Category = "emu" | "game" | "agent" | "web" | "demo";

export const categories: Record<Category, { code: string }> = {
  emu: { code: "EMU" },
  game: { code: "GAME" },
  agent: { code: "AGENT" },
  web: { code: "WEB" },
  demo: { code: "DEMO" },
};

interface Curated {
  id: string;
  category: Category;
  summary: string;
  tags: string[];
  /** Live deployment; must be an https://*.rmstdope.eu URL. */
  live?: string;
  /** Kept with its data and screenshots, but left out of the page for now. */
  hidden?: boolean;
}

/** Featured repositories, in display order. Only public repos belong here. */
const curated: Curated[] = [
  {
    id: "neser",
    category: "emu",
    summary:
      "Nintendo emulation systems engine in Rust focused on hardware accuracy and compatibility: NES, Game Boy/Color, Game Boy Advance, SNES and N64. Played mainly through the web frontend, with multiplayer over WebRTC.",
    tags: ["nes", "gameboy", "gba", "snes", "n64", "webrtc"],
    live: "https://neser.rmstdope.eu",
  },
  {
    id: "atlantis-hud",
    category: "game",
    summary:
      "A frontend for the play-by-email strategy game Atlantis, shipped both as a web app and as a desktop application.",
    tags: ["pbem", "desktop", "web"],
    live: "https://atlantis-hud.rmstdope.eu",
  },
  {
    id: "cerebro",
    category: "agent",
    summary:
      "Runs a fleet of AI coding agents on your repository in an end-to-end workflow: each piece of work is planned, built test-first in its own worktree, reviewed and merged, while you stay the navigator.",
    tags: ["ai-agents", "worktrees", "tui"],
  },
  {
    id: "raster",
    category: "emu",
    summary: "A high-level language for writing timing-critical NES ROMs.",
    tags: ["compiler", "nes", "6502"],
  },
  {
    id: "retroquest",
    category: "game",
    summary:
      "A point-and-click adventure in four acts that runs in the browser. All media in the game is generated with open-weight models.",
    tags: ["point-and-click", "browser", "open-weights"],
    live: "https://retroquest.rmstdope.eu",
  },
  {
    id: "content-studio",
    category: "game",
    summary:
      "Content tool for games: generates images, music and sound effects, and records narratives by casting voices by audition, recording line by line and checking every take with Whisper.",
    tags: ["images", "music", "sfx", "narration"],
  },
  {
    id: "dominos",
    category: "web",
    summary:
      "Pizza nights, ordered ahead: staff plan an event and its menu, invite guests by email, and guests build their pizza before orders close. Invite-only, in English and Swedish.",
    tags: ["react", "hono", "postgres", "i18n"],
    live: "https://dominos.rmstdope.eu",
  },
  {
    id: "rmstdope-dashboard",
    category: "web",
    summary:
      "Public, read-only dashboard for the apps on rmstdope.eu: health, version, deployment time and automation status for each, refreshed from a host collector every minute.",
    tags: ["dashboard", "ops", "no-framework"],
    live: "https://dashboard.rmstdope.eu",
  },
  {
    id: "slidecraft",
    hidden: true,
    category: "agent",
    summary:
      "An MDX presentation framework with build steps, shared-element morphs, a browser editor and export to a single HTML file or PDF.",
    tags: ["mdx", "slides", "pdf"],
  },
  {
    id: "DDXX",
    category: "demo",
    summary: "Demo engine from Dope Demo Productions, imported to GitHub.",
    tags: ["demo-engine", "realtime"],
  },
  {
    id: "4k-softsynth",
    category: "demo",
    summary:
      "My old 4k softsynth, imported in an attempt to port it to arm64 assembler: music synthesis small enough for a 4 kilobyte intro.",
    tags: ["4k", "synth", "sizecoding"],
  },
];

function checkLive(id: string, live: string | undefined) {
  if (live !== undefined && !liveUrl.test(live)) {
    throw new Error(
      `${id}: live URL must be https://<name>.rmstdope.eu, got ${live}`,
    );
  }
}

// Screenshots are optional: src/assets/screenshots/<repo id><n>.png (or .jpg,
// .webp), matched case-insensitively and shown in order of n. A file that
// matches no featured repository, or a repeated number, fails the build.
const screenshotFiles = import.meta.glob<{ default: ImageMetadata }>(
  "../assets/screenshots/*.{png,PNG,jpg,JPG,jpeg,JPEG,webp,WEBP}",
  { eager: true },
);

const screenshots = new Map<string, { n: number; image: ImageMetadata }[]>();
for (const [path, module] of Object.entries(screenshotFiles)) {
  const name = path
    .split("/")
    .pop()!
    .replace(/\.[^.]+$/, "")
    .toLowerCase();
  const match = /^(.+?)(\d+)$/.exec(name);
  const id = match?.[1];
  if (!id || !curated.some((project) => project.id.toLowerCase() === id)) {
    throw new Error(`${path} must be named <featured repository id><number>`);
  }
  const n = Number(match[2]);
  const shots = screenshots.get(id) ?? [];
  if (shots.some((shot) => shot.n === n)) {
    throw new Error(`more than one screenshot ${n} for ${id}`);
  }
  screenshots.set(id, [...shots, { n, image: module.default }]);
}

function screenshotsFor(id: string) {
  return (screenshots.get(id.toLowerCase()) ?? [])
    .sort((a, b) => a.n - b.n)
    .map((shot) => shot.image);
}

// Validate every project, shown or not, so hidden ones stay ready to return.
curated.forEach((project) => {
  checkLive(project.id, project.live);
  statsFor(project.id);
});

export const projects = curated
  .filter((project) => !project.hidden)
  .map((project, index) => {
    const stats = statsFor(project.id);
    return {
      ...project,
      code: `P-${String(index + 1).padStart(2, "0")}`,
      categoryCode: categories[project.category].code,
      url: `${github}/${project.id}`,
      ...formatRepo(stats),
      since: stats.createdAt.slice(0, 4),
      screenshots: screenshotsFor(project.id),
    };
  });

export type Project = (typeof projects)[number];
