import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MARKETING = path.join(ROOT, "marketing");

const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config/site.json"), "utf8"));
const products = JSON.parse(fs.readFileSync(path.join(ROOT, "data/products.json"), "utf8"));
const software = JSON.parse(fs.readFileSync(path.join(ROOT, "data/software.json"), "utf8"));
const kits = JSON.parse(fs.readFileSync(path.join(ROOT, "data/kits.json"), "utf8"));
const guides = JSON.parse(fs.readFileSync(path.join(ROOT, "data/guides.json"), "utf8"));

const baseUrl = (config.baseUrl || "https://YOUR-GITHUB-USERNAME.github.io/deskpilot").replace(/\/$/, "");
fs.mkdirSync(MARKETING, { recursive: true });

// 1. 10 High-CTR Pinterest Pins
const pins = [
  ...kits.map((k, i) => ({
    num: i + 1,
    board: "Minimalist Home Office & Desk Setups",
    title: k.pinterestHook,
    description: `${k.subtitle}. See the full ${k.productIds.length}-piece gear checklist + AI tools in our free DeskPilot blueprint. #desksetup #homeoffice #productivity #remotework #minimalistdesk`,
    link: `${baseUrl}/kits/${k.slug}/`,
    design: `Vertical 1000x1500 Canva pin. Warm off-white background (#FAFAF8), bold dark slate headline "${k.title}", numbered gear checklist on clean white cards, bottom CTA pill "Get the Full Blueprint".`
  })),
  ...guides.map((g, i) => ({
    num: kits.length + i + 1,
    board: "Tech Gadgets & AI Creator Workflow",
    title: g.title,
    description: `${g.description} Save this guide to compare starter vs. pro picks without guessing. #techsetup #wfhgear #aitools #creatorstudio #ergonomics`,
    link: `${baseUrl}/guides/${g.slug}/`,
    design: `Vertical 1000x1500 split comparison graphic. Teal & Amber badges comparing Budget vs. Pro pick with clean arrow callouts and readable sans-serif title.`
  })),
  {
    num: 10,
    board: "Remote Work Productivity Hacks",
    title: "30-Second Desk & AI Stack Finder (Free Custom Blueprint)",
    description: "Not sure which microphone, monitor light, or AI tools fit your budget? Take our free 4-question Setup Finder to get a custom hardware + software checklist.",
    link: `${baseUrl}/finder/`,
    design: `Minimalist quiz card preview showing 4 clean option tiles + teal "Generate My Blueprint" button.`
  }
];

const pinsMd = `# DeskPilot Pinterest Launch Pack (10 Ready-to-Post Pins)

> **Rule for Pinterest:** Always link your Pins to your **DeskPilot site pages** (never raw Amazon links) so Pinterest keeps your reach healthy and visitors click through your warm reviews.

${pins
  .map(
    (p) => `## Pin ${p.num}: ${p.title}
- **Board:** ${p.board}
- **Destination URL:** ${p.link}
- **Pin Description:** ${p.description}
- **Visual Design Prompt (Canva / Nano Banana):** ${p.design}
`
  )
  .join("\n")}
`;
fs.writeFileSync(path.join(MARKETING, "pinterest-pins.md"), pinsMd, "utf8");

// 2. 5 YouTube Shorts / Reels Scripts
const shorts = [
  {
    title: "Stop Buying Condenser Mics for Untreated Bedrooms",
    hook: "If your room sounds like a bathroom on Zoom or YouTube, stop buying condenser mics.",
    body: `Condenser microphones pick up your fan, keyboard, and street noise. Switch to a dynamic USB/XLR mic like the FIFINE K688 (budget pick) or Shure MV7+ (pro studio), keep it three inches from your mouth, and run one-click Studio Sound inside Descript.`,
    cta: `I put the exact starter mic + AI audio links in the DeskPilot Links Hub in the pinned comment.`,
    onScreen: "Dynamic Mic > Condenser | FIFINE K688 vs Shure MV7+ | Link in Pinned Comment"
  },
  {
    title: "3 Gadgets That Fix Eye Strain & Ugly Cables in 10 Minutes",
    hook: "Three desk upgrades that instantly make a cramped setup feel twice as clean.",
    body: `Number one: lift your screen off the table with a gas-spring monitor arm so your neck stops dropping. Number two: clip a Quntis or BenQ monitor light bar on top—zero screen glare, warm desk light. Number three: anchor your daily USB-C cord on an Orbitkey Desk Mat.`,
    cta: `Grab the full Minimalist Remote Desk Kit at our Links Hub below.`,
    onScreen: "1. Monitor Arm | 2. Glare-Free Light Bar | 3. Magnetic Desk Mat"
  },
  {
    title: "My 3-Tool AI Stack for Faceless YouTube Shorts",
    hook: "How solo creators ship daily Shorts in under 20 minutes without an editing team.",
    body: `Step one: draft tight hooks and comparisons with Writesonic. Step two: generate natural studio narration in ElevenLabs. Step three: drop the clip into Descript for automatic word-by-word captions and audio leveling.`,
    cta: `Test all three tools from our AI Creator Stack link in the description.`,
    onScreen: "Writesonic -> ElevenLabs -> Descript | Full Stack in Bio"
  },
  {
    title: "The 1.5-Pound Digital Nomad Office",
    hook: "Working from cafes ruins your posture and risks your client passwords—here is the fix.",
    body: `Pack a Nexstand K2 foldable laptop stand so your screen hits eye level, a single Anker 555 USB-C hub for 4K HDMI and 85W charging, and keep NordVPN running before touching public Wi-Fi.`,
    cta: `See the full Carry-On Nomad Pack on DeskPilot.`,
    onScreen: "Nexstand K2 + Anker 555 + NordVPN | Nomad Pack"
  },
  {
    title: "Let a 30-Second Quiz Pick Your Desk Gear",
    hook: "Stop watching 40 desk tour videos before buying one upgrade.",
    body: `Tell our free DeskPilot Setup Finder your role, budget tier, and biggest annoyance—eye glare, echoey mic, or messy cables—and it builds a custom Amazon hardware plus AI software blueprint you can copy in one click.`,
    cta: `Try the free 30-Second Setup Finder at the link in bio.`,
    onScreen: "4 Questions -> Custom Gear + AI Blueprint"
  }
];

const shortsMd = `# DeskPilot YouTube Shorts & Reels Scripts (5 Ready-to-Record Videos)

> **Pinned Comment / Bio Link for every Short:** \`${baseUrl}/links/\`

${shorts
  .map(
    (s, idx) => `## Short ${idx + 1}: ${s.title}
- **0–3s Hook:** "${s.hook}"
- **3–35s Script:** "${s.body}"
- **35–42s CTA:** "${s.cta}"
- **On-Screen Captions:** \`${s.onScreen}\`
- **Pinned Comment:** Full gear + AI tool links mentioned in this video -> ${baseUrl}/links/
`
  )
  .join("\n")}
`;
fs.writeFileSync(path.join(MARKETING, "youtube-shorts-scripts.md"), shortsMd, "utf8");

// 3. 3-Part Email Welcome Sequence
const emailMd = `# DeskPilot Automated 3-Email Welcome Sequence (for beehiiv)

## Email 1 (Send Immediately on Signup)
**Subject:** Your 15-Minute Desk & AI Blueprint is inside
**Body:**
Welcome to DeskPilot! Here is the exact checklist to fix eye strain, posture, and cable clutter in 15 minutes:
-> ${baseUrl}/guides/cable-management-ergonomics-checklist/

Want a custom gear + software recommendation for your exact budget? Take the 30-Second Setup Finder:
-> ${baseUrl}/finder/

Talk soon,
The DeskPilot Team

---

## Email 2 (Send Day 3 — Hardware Quick Wins)
**Subject:** The 2 desk upgrades that fix fatigue fastest
**Body:**
Most people start with aesthetic accessories—and still finish the day with neck tension and tired eyes.
Before anything else, fix:
1. Screen height: ${baseUrl}/gear/${products.find((p) => p.id === "huanuo-dual-monitor-arm").slug}/
2. Glare-free task lighting: ${baseUrl}/gear/${products.find((p) => p.id === "quntis-monitor-light-bar").slug}/

Read the full breakdown: ${baseUrl}/guides/minimalist-remote-desk-setup-guide/

---

## Email 3 (Send Day 6 — AI & Automation Stack)
**Subject:** 4 AI tools replacing 10 hours of weekly busywork
**Body:**
Great hardware keeps you comfortable; the right AI stack doubles what you ship:
- Voice & narration: ${software.find((s) => s.id === "elevenlabs").name} (${baseUrl}/software/elevenlabs/)
- Transcript video editing: ${software.find((s) => s.id === "descript").name} (${baseUrl}/software/descript/)
- Workflow automation: ${software.find((s) => s.id === "make").name} (${baseUrl}/software/make/)
- Owned newsletter growth: ${software.find((s) => s.id === "beehiiv").name} (${baseUrl}/software/beehiiv/)

Browse the complete stack: ${baseUrl}/software/
`;
fs.writeFileSync(path.join(MARKETING, "email-welcome-sequence.md"), emailMd, "utf8");

console.log("Generated 3 marketing packs in marketing/: pinterest-pins.md, youtube-shorts-scripts.md, email-welcome-sequence.md");
