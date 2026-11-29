#!/usr/bin/env node
// Pixel Studio: generates an animated pixel-art profile (room, about card, stats HUD,
// section headers, project cards, contribution log) as plain SVGs from live GitHub data.
// No dependencies. Usage: GITHUB_TOKEN=... node scripts/pixel-studio.mjs
import { mkdirSync, writeFileSync } from "node:fs";

// ─── Config ──────────────────────────────────────────────────────────────────
const CONFIG = {
  login: "sah-rohan",
  displayName: "Rohan Sah",
  timezone: "America/Chicago", // drives the window's sky (day / dusk / night)
  about: {
    tagline: "I build distributed systems, cloud infra and ML that ship.",
    lines: [
      "Full-stack SWE @ John Deere Financial",
      "AI/ML research @ UCSF (IBD treatment planning)",
      "Software lead @ Indu Sah Foundation",
      "Student @ Iowa State University",
    ],
  },
  headers: ["Interests", "Currently working on", "Projects", "Skills"],
  projects: [
    { repo: "sah-rohan/Federated-Learning-Platform", desc: "Privacy-preserving ML across edge devices: models travel, raw data never does." },
    { repo: "Indu-Sah-Foundation/ISF-Backend", desc: "High-performance Go backend on Azure + Terraform for the Indu Sah Foundation." },
    { repo: "sah-rohan/Dirtributed-KV-Store", desc: "Fault-tolerant KV store on Raft: leader election, log replication, failover." },
    { repo: "sah-rohan/quantumcomputing-groversalgorithm", desc: "Grover's algorithm 3-SAT solver in Qiskit with phase-kickback oracles." },
  ],
  outDir: "pixel",
};

// ─── Themes ──────────────────────────────────────────────────────────────────
const THEMES = {
  dark: {
    bg: "#0d1117", wall: "#161b2e", wallStripe: "#1a2036", floor: "#2b2118", floorLine: "#211912",
    wood: "#5a3d26", woodDark: "#3e2a1a", woodLight: "#76523a", frame: "#0b0e18",
    panel: "#111726", panelBorder: "#2a3350", text: "#e6edf3", muted: "#8b98b8", accent: "#7ee787",
    accent2: "#79c0ff", sign: "#c9c2a8", signText: "#2a2a24", screen: "#0a0f0a", screenText: "#7ee787",
    shadow: "rgba(0,0,0,0.35)", empty: "#1b2235", glow: "#ffd66b",
  },
  light: {
    bg: "#ffffff", wall: "#efe6d6", wallStripe: "#e8dcc8", floor: "#b48a62", floorLine: "#9d7552",
    wood: "#8a5a36", woodDark: "#6b4428", woodLight: "#a87249", frame: "#4a3a2c",
    panel: "#fbf7ef", panelBorder: "#d8c9ae", text: "#24292f", muted: "#6e6250", accent: "#1a7f37",
    accent2: "#0969da", sign: "#3a342c", signText: "#f3ecd8", screen: "#14201a", screenText: "#8ff0a4",
    shadow: "rgba(60,40,20,0.18)", empty: "#ebe2d0", glow: "#ffcf4a",
  },
};
const LEVELS = {
  dark: ["#1b2235", "#0e4429", "#006d32", "#26a641", "#39d353"],
  light: ["#ebe2d0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
};

// ─── Bitmap font (5x7, original) ─────────────────────────────────────────────
const G = {
  A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  B: ["#### ", "#   #", "#   #", "#### ", "#   #", "#   #", "#### "],
  C: [" ### ", "#   #", "#    ", "#    ", "#    ", "#   #", " ### "],
  D: ["#### ", "#   #", "#   #", "#   #", "#   #", "#   #", "#### "],
  E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
  F: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#    "],
  G: [" ### ", "#   #", "#    ", "# ###", "#   #", "#   #", " ####"],
  H: ["#   #", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  I: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "#####"],
  J: ["  ###", "   # ", "   # ", "   # ", "   # ", "#  # ", " ##  "],
  K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"],
  L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
  M: ["#   #", "## ##", "# # #", "# # #", "#   #", "#   #", "#   #"],
  N: ["#   #", "##  #", "# # #", "#  ##", "#   #", "#   #", "#   #"],
  O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  P: ["#### ", "#   #", "#   #", "#### ", "#    ", "#    ", "#    "],
  Q: [" ### ", "#   #", "#   #", "#   #", "# # #", "#  # ", " ## #"],
  R: ["#### ", "#   #", "#   #", "#### ", "# #  ", "#  # ", "#   #"],
  S: [" ####", "#    ", "#    ", " ### ", "    #", "    #", "#### "],
  T: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  "],
  U: ["#   #", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  V: ["#   #", "#   #", "#   #", "#   #", "#   #", " # # ", "  #  "],
  W: ["#   #", "#   #", "#   #", "# # #", "# # #", "## ##", "#   #"],
  X: ["#   #", "#   #", " # # ", "  #  ", " # # ", "#   #", "#   #"],
  Y: ["#   #", "#   #", " # # ", "  #  ", "  #  ", "  #  ", "  #  "],
  Z: ["#####", "    #", "   # ", "  #  ", " #   ", "#    ", "#####"],
  0: [" ### ", "#   #", "#  ##", "# # #", "##  #", "#   #", " ### "],
  1: ["  #  ", " ##  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
  2: [" ### ", "#   #", "    #", "   # ", "  #  ", " #   ", "#####"],
  3: ["#####", "   # ", "  #  ", "   # ", "    #", "#   #", " ### "],
  4: ["   # ", "  ## ", " # # ", "#  # ", "#####", "   # ", "   # "],
  5: ["#####", "#    ", "#### ", "    #", "    #", "#   #", " ### "],
  6: ["  ## ", " #   ", "#    ", "#### ", "#   #", "#   #", " ### "],
  7: ["#####", "    #", "   # ", "  #  ", " #   ", " #   ", " #   "],
  8: [" ### ", "#   #", "#   #", " ### ", "#   #", "#   #", " ### "],
  9: [" ### ", "#   #", "#   #", " ####", "    #", "   # ", " ##  "],
  ">": ["#    ", " #   ", "  #  ", "   # ", "  #  ", " #   ", "#    "],
  ".": ["     ", "     ", "     ", "     ", "     ", "     ", "  #  "],
  "-": ["     ", "     ", "     ", " ### ", "     ", "     ", "     "],
  ":": ["     ", "  #  ", "     ", "     ", "     ", "  #  ", "     "],
  "/": ["    #", "    #", "   # ", "  #  ", " #   ", "#    ", "#    "],
  "!": ["  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "     ", "  #  "],
  "+": ["     ", "  #  ", "  #  ", "#####", "  #  ", "  #  ", "     "],
  "'": ["  #  ", "  #  ", "     ", "     ", "     ", "     ", "     "],
  "&": [" ##  ", "#  # ", " ##  ", " #   ", "# # #", "#  # ", " ## #"],
};

/** Draw text in the bitmap font as one <path> (fast, crisp). Returns { svg, width }. */
function pixelText(str, x, y, scale, fill, extra = "") {
  let d = "";
  let cx = x;
  for (const ch of str.toUpperCase()) {
    const g = G[ch];
    if (g) {
      g.forEach((row, ry) => {
        for (let rx = 0; rx < 5; rx++) {
          if (row[rx] === "#") d += `M${cx + rx * scale} ${y + ry * scale}h${scale}v${scale}h-${scale}z`;
        }
      });
    }
    cx += 6 * scale;
  }
  return { svg: `<path d="${d}" fill="${fill}" ${extra}/>`, width: cx - x - scale };
}
const pixelWidth = (str, scale) => str.length * 6 * scale - scale;

// ─── Helpers ─────────────────────────────────────────────────────────────────
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const trunc = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const r = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "K" : String(n));
const MONO = `font-family="ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace"`;

function svgDoc(w, h, body, title, style = "") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" shape-rendering="crispEdges">
<title>${esc(title)}</title>
<style>${style}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
${body}
</svg>
`;
}

/** Pixel panel: rectangle with notched corners and a 2px pixel border. */
function panel(x, y, w, h, t, fill = t.panel) {
  const b = 4;
  return [
    r(x + b, y, w - 2 * b, h, t.panelBorder),
    r(x, y + b, w, h - 2 * b, t.panelBorder),
    r(x + b, y + 2, w - 2 * b, h - 4, fill),
    r(x + 2, y + b, w - 4, h - 2 * b, fill),
  ].join("");
}

function wrap(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars) { lines.push(cur.trim()); cur = w; }
    else cur += " " + w;
  }
  if (cur.trim()) lines.push(cur.trim());
  return lines;
}

// ─── Data ────────────────────────────────────────────────────────────────────
async function gql(query, variables, token) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "pixel-studio" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

async function loadData(token) {
  const q = `query($login:String!){
    user(login:$login){
      id name login company location followers{totalCount}
      pullRequests{totalCount}
      contributionsCollection{
        totalCommitContributions totalPullRequestContributions restrictedContributionsCount
        contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } }
      }
      repositories(first:100, ownerAffiliations:OWNER, isFork:false, privacy:PUBLIC, orderBy:{field:PUSHED_AT,direction:DESC}){
        totalCount
        nodes{
          name stargazerCount pushedAt
          languages(first:8, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name color } } }
          defaultBranchRef{ target{ ... on Commit{ history(first:15){ nodes{ messageHeadline committedDate author{ user{ login } } } } } } }
        }
      }
    }
  }`;
  const { user } = await gql(q, { login: CONFIG.login }, token);

  // Languages by bytes across owned repos.
  const langs = new Map();
  for (const repo of user.repositories.nodes) {
    for (const e of repo.languages.edges) {
      const cur = langs.get(e.node.name) || { name: e.node.name, color: e.node.color || "#8b949e", size: 0 };
      cur.size += e.size;
      langs.set(e.node.name, cur);
    }
  }
  const langList = [...langs.values()].filter((l) => !/^(Jupyter Notebook|HTML|CSS|Dockerfile|Makefile|Shell|HCL|Procfile)$/.test(l.name) || langs.size < 6).sort((a, b) => b.size - a.size).slice(0, 7);
  const totalLang = langList.reduce((s, l) => s + l.size, 0) || 1;
  langList.forEach((l) => (l.pct = l.size / totalLang));

  // Recent commits authored by the user, newest first.
  const commits = [];
  for (const repo of user.repositories.nodes.slice(0, 12)) {
    const hist = repo.defaultBranchRef?.target?.history?.nodes || [];
    for (const c of hist) {
      if (c.author?.user?.login?.toLowerCase() === CONFIG.login.toLowerCase() && !/^Merge (pull request|branch)/.test(c.messageHeadline)) {
        commits.push({ repo: repo.name, msg: c.messageHeadline, date: c.committedDate });
      }
    }
  }
  commits.sort((a, b) => b.date.localeCompare(a.date));

  // Calendar + streaks.
  const days = user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
  let best = 0, run = 0;
  for (const d of days) { run = d.contributionCount > 0 ? run + 1 : 0; best = Math.max(best, run); }
  let current = 0;
  let i = days.length - 1;
  if (days[i] && days[i].contributionCount === 0) i--; // today not counted yet
  for (; i >= 0 && days[i].contributionCount > 0; i--) current++;

  const stars = user.repositories.nodes.reduce((s, x) => s + x.stargazerCount, 0);

  // Projects.
  const projects = [];
  for (const p of CONFIG.projects) {
    const [owner, name] = p.repo.split("/");
    try {
      const { repository } = await gql(
        `query($o:String!,$n:String!){repository(owner:$o,name:$n){name stargazerCount forkCount primaryLanguage{name color} pushedAt}}`,
        { o: owner, n: name }, token);
      projects.push({ ...p, ...repository });
    } catch {
      projects.push({ ...p, name, stargazerCount: 0, forkCount: 0, primaryLanguage: null });
    }
  }

  return {
    name: CONFIG.displayName || user.name || user.login,
    login: user.login,
    company: user.company,
    followers: user.followers.totalCount,
    repoCount: user.repositories.totalCount,
    commitsYear: user.contributionsCollection.totalCommitContributions + user.contributionsCollection.restrictedContributionsCount,
    prs: user.pullRequests.totalCount,
    stars,
    totalContrib: user.contributionsCollection.contributionCalendar.totalContributions,
    days, current, best, langs: langList, commits: commits.slice(0, 8), projects,
  };
}

// ─── Room ────────────────────────────────────────────────────────────────────
function skyFor(timezone) {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: timezone }).format(new Date()));
  if (hour >= 7 && hour < 17) return { phase: "day", top: "#6fb6ff", bottom: "#b7dcff", hour };
  if ((hour >= 17 && hour < 20) || (hour >= 5 && hour < 7)) return { phase: "dusk", top: "#ff9a62", bottom: "#ffd29a", hour };
  return { phase: "night", top: "#0b1640", bottom: "#24346e", hour };
}

function renderRoom(data, mode) {
  const t = THEMES[mode];
  const W = 860, H = 340, P = 4; // P = pixel unit
  const sky = skyFor(CONFIG.timezone);
  const floorY = 268;
  const parts = [];

  // Wall + planks
  parts.push(r(0, 0, W, H, t.wall));
  for (let x = 0; x < W; x += 40) parts.push(r(x, 0, 20, floorY, t.wallStripe));
  parts.push(r(0, floorY - 8, W, 8, t.woodDark)); // baseboard
  parts.push(r(0, floorY, W, H - floorY, t.floor));
  for (let row = 0; row < 4; row++) {
    const y = floorY + 16 + row * 18;
    parts.push(r(0, y, W, 2, t.floorLine));
    for (let x = (row % 2) * 60; x < W; x += 120) parts.push(r(x, y - 16, 2, 16, t.floorLine));
  }

  // Window (left)
  const wx = 60, wy = 44, ww = 176, wh = 136;
  parts.push(r(wx - 8, wy - 8, ww + 16, wh + 16, t.frame));
  parts.push(`<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky.top}"/><stop offset="1" stop-color="${sky.bottom}"/></linearGradient>
<clipPath id="win"><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}"/></clipPath>
<clipPath id="screen"><rect x="352" y="118" width="196" height="84"/></clipPath></defs>`);
  parts.push(`<g clip-path="url(#win)">${r(wx, wy, ww, wh, "url(#sky)")}`);
  if (sky.phase === "night") {
    const starPts = [[18, 14], [52, 30], [90, 12], [130, 26], [160, 46], [30, 60], [110, 62], [150, 10], [70, 50]];
    starPts.forEach(([sx, sy], k) => parts.push(r(wx + sx, wy + sy, 4, 4, "#fff6d6", `class="tw" style="animation-delay:${(k * 0.37).toFixed(2)}s"`)));
    // moon
    parts.push(r(wx + 124, wy + 26, 24, 24, "#f4efd8"), r(wx + 120, wy + 30, 4, 16, "#f4efd8"), r(wx + 136, wy + 30, 12, 12, "#d9d2b4"));
  } else {
    const sunC = sky.phase === "day" ? "#ffd93d" : "#ff7b3a";
    const sy = sky.phase === "day" ? 22 : 74;
    parts.push(`<g class="sun">${r(wx + 120, wy + sy, 28, 28, sunC)}${r(wx + 116, wy + sy + 4, 36, 20, sunC)}${r(wx + 124, wy + sy - 4, 20, 36, sunC)}</g>`);
  }
  // drifting clouds
  const cloudC = sky.phase === "night" ? "#3a4a80" : "#ffffff";
  const cloud = (cx, cy) => `${r(cx, cy, 40, 12, cloudC)}${r(cx + 8, cy - 8, 20, 8, cloudC)}${r(cx + 28, cy - 4, 8, 4, cloudC)}`;
  parts.push(`<g class="cloud1">${cloud(wx - 60, wy + 40)}</g><g class="cloud2">${cloud(wx - 120, wy + 86)}</g></g>`);
  // muntins + sill
  parts.push(r(wx + ww / 2 - 4, wy, 8, wh, t.frame), r(wx, wy + wh / 2 - 4, ww, 8, t.frame));
  parts.push(r(wx - 20, wy + wh + 8, ww + 40, 10, t.woodLight), r(wx - 20, wy + wh + 18, ww + 40, 4, t.woodDark));

  // Name sign (top center)
  const name = data.name.toUpperCase();
  let scale = 4;
  while (pixelWidth(name, scale) > 300 && scale > 2) scale--;
  const nw = pixelWidth(name, scale);
  const sx = 300 + (300 - nw) / 2;
  parts.push(r(sx - 20, 28, nw + 40, 7 * scale + 28, t.frame), r(sx - 16, 32, nw + 32, 7 * scale + 20, t.sign));
  parts.push(pixelText(name, sx, 42, scale, t.signText).svg);

  // Clock (top right) — hands start at the render time, minute hand sweeps
  const cx = 720, cy = 66;
  parts.push(`<circle cx="${cx}" cy="${cy}" r="30" fill="${t.frame}" shape-rendering="auto"/><circle cx="${cx}" cy="${cy}" r="25" fill="#e8e2cc" shape-rendering="auto"/>`);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    parts.push(r(Math.round(cx + Math.sin(a) * 20) - 1, Math.round(cy - Math.cos(a) * 20) - 1, 3, 3, "#5a5446"));
  }
  const hourAngle = ((sky.hour % 12) / 12) * 360;
  parts.push(`<g transform="rotate(${hourAngle} ${cx} ${cy})"><rect x="${cx - 2}" y="${cy - 13}" width="4" height="15" fill="#2c2a24"/></g>`);
  parts.push(`<g class="minute" style="transform-origin:${cx}px ${cy}px"><rect x="${cx - 1.5}" y="${cy - 20}" width="3" height="22" fill="#2c2a24"/></g>`);
  parts.push(r(cx - 3, cy - 3, 6, 6, "#c0392b"));

  // Bookshelf (right) — a book per language, height ∝ share
  const shelfX = 632, shelfY1 = 150, shelfW = 180;
  parts.push(r(shelfX, shelfY1, shelfW, 10, t.woodLight), r(shelfX, shelfY1 + 10, shelfW, 4, t.woodDark));
  parts.push(r(shelfX + 8, shelfY1 + 14, 6, 10, t.woodDark), r(shelfX + shelfW - 14, shelfY1 + 14, 6, 10, t.woodDark));
  let bx = shelfX + 10;
  data.langs.forEach((l, k) => {
    const bh = Math.round(36 + l.pct * 60);
    const bw = 18 + (k % 2) * 4;
    const tilt = k === data.langs.length - 1 ? `transform="rotate(-12 ${bx + bw} ${shelfY1})"` : "";
    parts.push(`<g ${tilt}>${r(bx, shelfY1 - bh, bw, bh, l.color)}${r(bx, shelfY1 - bh + 8, bw, 3, "rgba(0,0,0,0.25)")}${r(bx, shelfY1 - 14, bw, 3, "rgba(0,0,0,0.25)")}${r(bx + 2, shelfY1 - bh, 3, bh, "rgba(255,255,255,0.18)")}</g>`);
    bx += bw + 3;
  });
  // second shelf: language legend
  const shelfY2 = 222;
  parts.push(r(shelfX, shelfY2, shelfW, 10, t.woodLight), r(shelfX, shelfY2 + 10, shelfW, 4, t.woodDark));
  data.langs.slice(0, 4).forEach((l, k) => {
    const lx = shelfX + 4 + (k % 2) * 100, ly = 168 + Math.floor(k / 2) * 16;
    parts.push(r(lx, ly, 8, 8, l.color), `<text x="${lx + 12}" y="${ly + 8}" ${MONO} font-size="10" fill="${t.muted}">${esc(trunc(l.name, 10))} ${Math.round(l.pct * 100)}%</text>`);
  });
  // trophy on shelf 2: stars
  parts.push(r(shelfX + 20, shelfY2 - 22, 20, 12, "#e3b341"), r(shelfX + 26, shelfY2 - 10, 8, 6, "#e3b341"), r(shelfX + 22, shelfY2 - 4, 16, 4, "#b8862b"));
  parts.push(`<text x="${shelfX + 52}" y="${shelfY2 - 6}" ${MONO} font-size="10" fill="${t.muted}">★${fmt(data.stars)}</text>`);

  // Desk + monitor (center)
  const deskX = 300, deskY = 218, deskW = 300;
  parts.push(r(deskX, deskY, deskW, 12, t.woodLight), r(deskX, deskY + 12, deskW, 6, t.woodDark));
  parts.push(r(deskX + 14, deskY + 18, 10, floorY - deskY - 18, t.woodDark), r(deskX + deskW - 24, deskY + 18, 10, floorY - deskY - 18, t.woodDark));
  parts.push(r(deskX + deskW - 110, deskY + 18, 80, 30, t.wood), r(deskX + deskW - 74, deskY + 30, 8, 4, t.woodLight)); // drawer
  // monitor
  parts.push(r(340, 106, 220, 106, t.frame), r(346, 112, 208, 94, t.screen));
  parts.push(r(436, 212, 28, 6, t.frame), r(420, 216, 60, 4, t.frame));
  // scrolling terminal
  const lines = ["$ git log --oneline"];
  if (data.commits.length === 0) lines.push("  (no recent public commits)");
  for (const c of data.commits) lines.push(`${trunc(c.repo, 8)}: ${trunc(c.msg.replace(/^(feat|fix|chore|docs|refactor)(\([^)]*\))?:\s*/i, ""), 21)}`);
  lines.push("$ git log | wc -l", `${data.totalContrib} contributions/yr`);
  const lh = 14;
  const block = lines.map((l, k) => `<text x="354" y="${130 + k * lh}" ${MONO} font-size="10" fill="${l.startsWith("$") ? t.accent2 : t.screenText}">${esc(l)}</text>`).join("");
  const scrollH = lines.length * lh;
  parts.push(`<g clip-path="url(#screen)"><g class="scroll">${block}<g transform="translate(0 ${scrollH})">${block}</g></g></g>`);
  parts.push(r(540, 192, 6, 10, t.screenText, `class="blink"`));
  // keyboard + mug + lamp
  parts.push(r(392, deskY - 6, 116, 6, "#3b4256"), r(396, deskY - 5, 108, 2, "#596179"));
  parts.push(r(530, deskY - 20, 18, 20, "#d1495b"), r(548, deskY - 16, 6, 10, "#d1495b"), r(551, deskY - 13, 3, 4, t.woodLight));
  for (let k = 0; k < 3; k++) parts.push(r(533 + k * 5, deskY - 30, 3, 8, t.muted, `class="steam" style="animation-delay:${k * 0.6}s" opacity="0.6"`));
  parts.push(r(306, deskY - 4, 22, 4, t.frame), r(315, deskY - 48, 4, 44, t.frame), r(302, deskY - 62, 30, 14, "#d8b04a"), r(306, deskY - 48, 22, 3, t.glow, `class="glow"`));

  // Chair
  parts.push(r(430, 230, 44, 8, "#2f3547"), r(448, 238, 8, 22, "#2f3547"), r(432, 260, 40, 4, "#2f3547"));

  // Plant (left floor)
  parts.push(`<g class="sway" style="transform-origin:110px 236px">${r(104, 196, 8, 40, "#2e7d32")}${r(88, 204, 16, 8, "#43a047")}${r(112, 190, 18, 8, "#43a047")}${r(84, 220, 20, 8, "#2e7d32")}${r(112, 214, 22, 8, "#388e3c")}${r(100, 182, 10, 10, "#66bb6a")}</g>`);
  parts.push(r(88, 236, 44, 32, "#b5532f"), r(84, 232, 52, 8, "#c96a42"));

  // Sleeping cat (right floor) + Zzz
  const kx = 690, ky = 244;
  parts.push(r(kx, ky, 64, 24, "#d08a3e"), r(kx + 48, ky - 12, 24, 24, "#d08a3e"), r(kx + 50, ky - 18, 6, 6, "#d08a3e"), r(kx + 64, ky - 18, 6, 6, "#d08a3e"));
  parts.push(r(kx + 54, ky - 2, 6, 2, "#5a3b1a"), r(kx + 64, ky - 2, 6, 2, "#5a3b1a"));
  parts.push(r(kx + 8, ky + 6, 40, 4, "#b8732c"), r(kx - 16, ky + 16, 20, 6, "#d08a3e"));
  parts.push(`<g class="breathe" style="transform-origin:${kx + 32}px ${ky + 24}px">${r(kx + 4, ky - 4, 44, 4, "#d08a3e")}</g>`);
  ["Z", "Z", "Z"].forEach((z, k) => parts.push(`<g class="zz" style="animation-delay:${k * 1.1}s">${pixelText(z, kx + 70 + k * 10, ky - 40 - k * 12, 2 + (k === 2 ? 1 : 0), t.muted).svg}</g>`));

  // Rug + footer
  parts.push(r(380, 282, 140, 8, "#7b3f61"), r(372, 290, 156, 8, "#9a5078"), r(380, 298, 140, 4, "#7b3f61"));
  const upd = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: CONFIG.timezone }).format(new Date());
  parts.push(`<text x="${W - 12}" y="${H - 10}" ${MONO} font-size="10" text-anchor="end" fill="rgba(255,255,255,0.45)">updated ${esc(upd)} · ${data.repoCount} repos · ${data.followers} followers</text>`);

  const style = `
.tw{animation:tw 2.4s steps(2) infinite}@keyframes tw{50%{opacity:.25}}
.cloud1{animation:drift 26s linear infinite}.cloud2{animation:drift 38s linear infinite;animation-delay:-14s}
@keyframes drift{from{transform:translateX(0)}to{transform:translateX(300px)}}
.sun{animation:pulse 4s steps(2) infinite}@keyframes pulse{50%{opacity:.85}}
.minute{animation:spin 60s steps(60) infinite}@keyframes spin{to{transform:rotate(360deg)}}
.scroll{animation:scroll ${Math.max(10, lines.length * 1.6)}s linear infinite}@keyframes scroll{to{transform:translateY(-${scrollH}px)}}
.blink{animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
.steam{animation:steam 1.8s ease-out infinite}@keyframes steam{0%{transform:translateY(4px);opacity:0}40%{opacity:.6}100%{transform:translateY(-10px);opacity:0}}
.glow{animation:glow 3s steps(3) infinite}@keyframes glow{50%{opacity:.5}}
.sway{animation:sway 4s ease-in-out infinite alternate}@keyframes sway{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}
.breathe{animation:breathe 3s ease-in-out infinite}@keyframes breathe{50%{transform:translateY(-2px)}}
.zz{opacity:0;animation:zz 3.3s ease-out infinite}@keyframes zz{0%{opacity:0;transform:translate(0,6px)}30%{opacity:1}100%{opacity:0;transform:translate(8px,-14px)}}`;
  return svgDoc(W, H, `<g>${parts.join("")}</g>`, `${data.name}'s pixel studio`, style);
}

// ─── About card ──────────────────────────────────────────────────────────────
function renderAbout(data, mode) {
  const t = THEMES[mode];
  const W = 860, H = 168;
  const p = [panel(0, 0, W, H, t)];
  p.push(pixelText("> ABOUT", 24, 22, 3, t.accent).svg);
  p.push(r(24 + pixelWidth("> ABOUT", 3) + 6, 22, 9, 21, t.accent, `class="blink"`));
  p.push(`<text x="24" y="70" ${MONO} font-size="15" font-weight="700" fill="${t.text}">"${esc(CONFIG.about.tagline)}"</text>`);
  CONFIG.about.lines.forEach((l, k) => {
    const x = 24 + (k % 2) * 420, y = 102 + Math.floor(k / 2) * 26;
    p.push(r(x, y - 9, 8, 8, [t.accent, t.accent2, "#e3b341", "#f778ba"][k % 4]));
    p.push(`<text x="${x + 16}" y="${y}" ${MONO} font-size="13" fill="${t.muted}">${esc(l)}</text>`);
  });
  return svgDoc(W, H, p.join(""), `About ${data.name}`, `.blink{animation:b 1s steps(1) infinite}@keyframes b{50%{opacity:0}}`);
}

// ─── Stats HUD ───────────────────────────────────────────────────────────────
function renderHud(data, mode) {
  const t = THEMES[mode];
  const W = 860, H = 112;
  const tiles = [
    ["COMMITS", fmt(data.commitsYear), "THIS YEAR", t.accent],
    ["PULL REQS", fmt(data.prs), "ALL TIME", t.accent2],
    ["STARS", fmt(data.stars), "EARNED", "#e3b341"],
    ["STREAK", String(data.current), data.current === 1 ? "DAY" : "DAYS", "#f778ba"],
    ["BEST", String(data.best), data.best === 1 ? "DAY" : "DAYS", "#ff9a62"],
  ];
  const gap = 12, tw = (W - gap * 4) / 5;
  const p = [];
  tiles.forEach(([label, val, sub, color], k) => {
    const x = Math.round(k * (tw + gap));
    p.push(panel(x, 0, Math.round(tw), H, t));
    p.push(r(x + 4, 2, Math.round(tw) - 8, 6, color));
    p.push(pixelText(label, x + 14, 20, 2, t.muted).svg);
    p.push(`<g class="pop" style="animation-delay:${k * 0.15}s">${pixelText(val, x + 14, 44, 4, t.text).svg}</g>`);
    p.push(pixelText(sub, x + 14, 84, 2, color).svg);
  });
  return svgDoc(W, H, p.join(""), "Commits, pull requests, stars, current and best streak",
    `.pop{animation:pop 2.4s steps(2) infinite}@keyframes pop{50%{transform:translateY(-2px)}}`);
}

// ─── Section header ──────────────────────────────────────────────────────────
function renderHeader(title, mode) {
  const t = THEMES[mode];
  const W = 860, H = 52;
  const label = "> " + title.toUpperCase();
  const tw = pixelWidth(label, 3);
  const p = [pixelText(label, 0, 14, 3, t.text).svg];
  p.push(r(tw + 8, 14, 9, 21, t.accent, `class="blink"`));
  for (let x = tw + 32; x < W; x += 12) p.push(r(x, 26, 6, 3, t.panelBorder));
  return svgDoc(W, H, p.join(""), title, `.blink{animation:b 1s steps(1) infinite}@keyframes b{50%{opacity:0}}`);
}

// ─── Project card ────────────────────────────────────────────────────────────
function renderCard(proj, idx, mode) {
  const t = THEMES[mode];
  const W = 420, H = 132;
  const lang = proj.primaryLanguage || { name: "—", color: "#8b949e" };
  const p = [panel(0, 0, W, H, t)];
  p.push(r(4, 2, W - 8, 6, lang.color || "#8b949e"));
  // folder icon
  p.push(r(18, 24, 8, 4, "#e3b341"), r(18, 28, 20, 14, "#e3b341"), r(18, 30, 20, 2, "#b8862b"));
  p.push(`<text x="48" y="40" ${MONO} font-size="15" font-weight="700" fill="${t.accent2}">${esc(trunc(proj.name, 34))}</text>`);
  wrap(proj.desc || "", 52).slice(0, 2).forEach((l, k) =>
    p.push(`<text x="18" y="${68 + k * 18}" ${MONO} font-size="12" fill="${t.muted}">${esc(l)}</text>`));
  p.push(r(18, 106, 10, 10, lang.color || "#8b949e"));
  p.push(`<text x="34" y="115" ${MONO} font-size="12" fill="${t.text}">${esc(lang.name)}</text>`);
  p.push(`<text x="${W - 18}" y="115" ${MONO} font-size="12" text-anchor="end" fill="${t.text}">★ ${proj.stargazerCount ?? 0}   ⑂ ${proj.forkCount ?? 0}</text>`);
  p.push(pixelText(String(idx + 1).padStart(2, "0"), W - 40, 24, 2, t.panelBorder).svg);
  return svgDoc(W, H, p.join(""), `${proj.name}: ${proj.desc || ""}`);
}

// ─── Contribution log ────────────────────────────────────────────────────────
function renderLog(data, mode) {
  const t = THEMES[mode];
  const lv = LEVELS[mode];
  const W = 860, H = 214;
  const weeks = 26;
  const days = data.days.slice(-weeks * 7 - (data.days.length % 7 ? 7 - (data.days.length % 7) : 0));
  // align to weeks starting Sunday
  const firstDow = new Date(days[0].date + "T00:00:00Z").getUTCDay();
  const padded = Array(firstDow).fill(null).concat(days);
  const cols = Math.ceil(padded.length / 7);
  const max = Math.max(1, ...days.map((d) => d.contributionCount));
  const cell = 14, gap = 4;
  const gridW = cols * (cell + gap) - gap;
  const ox = 24, oy = 48;
  const p = [panel(0, 0, W, H, t)];
  p.push(pixelText("> LOG: LAST 26 WEEKS", 24, 18, 2, t.accent).svg);
  for (let c = 0; c < cols; c++) {
    for (let d = 0; d < 7; d++) {
      const day = padded[c * 7 + d];
      if (!day) continue;
      const n = day.contributionCount;
      const level = n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4));
      p.push(r(ox + c * (cell + gap), oy + d * (cell + gap), cell, cell, lv[level],
));
    }
  }
  // scanning cursor
  p.push(r(ox - 2, oy - 4, cell + 4, 7 * (cell + gap) + 4, "none", `stroke="${t.accent}" stroke-width="2" class="scan"`));
  // side stats
  const sx = ox + gridW + 32;
  const stat = (y, label, val, color) => {
    p.push(pixelText(label, sx, y, 2, t.muted).svg);
    p.push(pixelText(val, sx, y + 20, 3, color).svg);
  };
  const last26 = days.reduce((s, d) => s + d.contributionCount, 0);
  stat(48, "26 WEEKS", fmt(last26), t.text);
  stat(96, "THIS YEAR", fmt(data.totalContrib), t.accent);
  stat(148, "BEST STREAK", `${data.best}D`, "#ff9a62");
  // legend
  const lgx = ox, lgy = H - 22;
  p.push(`<text x="${lgx}" y="${lgy + 9}" ${MONO} font-size="10" fill="${t.muted}">less</text>`);
  lv.forEach((c, k) => p.push(r(lgx + 30 + k * 14, lgy, 10, 10, c)));
  p.push(`<text x="${lgx + 104}" y="${lgy + 9}" ${MONO} font-size="10" fill="${t.muted}">more</text>`);
  const style = `.scan{animation:scan ${(cols * 0.25).toFixed(1)}s steps(${cols}) infinite}@keyframes scan{to{transform:translateX(${cols * (cell + gap)}px)}}`;
  return svgDoc(W, H, p.join(""), "The last 26 weeks of contributions, streak and yearly total", style);
}

// ─── Main ────────────────────────────────────────────────────────────────────
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) { console.error("Set GITHUB_TOKEN"); process.exit(1); }
const data = await loadData(token);
mkdirSync(CONFIG.outDir, { recursive: true });
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
for (const mode of ["dark", "light"]) {
  const out = (name, svg) => writeFileSync(`${CONFIG.outDir}/${name}-${mode}.svg`, svg);
  out("room", renderRoom(data, mode));
  out("about", renderAbout(data, mode));
  out("hud", renderHud(data, mode));
  out("log", renderLog(data, mode));
  CONFIG.headers.forEach((h) => out(`header-${slug(h)}`, renderHeader(h, mode)));
  data.projects.forEach((pr, k) => out(`card-${k + 1}`, renderCard(pr, k, mode)));
}
console.log(`Pixel Studio: wrote SVGs to ${CONFIG.outDir}/ (${data.commits.length} commits, ${data.langs.length} languages, streak ${data.current}/${data.best})`);
