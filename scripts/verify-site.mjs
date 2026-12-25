import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config/site.json"), "utf8"));
const errors = [];

function walkHtml(dir) {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out = out.concat(walkHtml(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

// 1. Required files & images
const requiredFiles = [
  "index.html",
  "sitemap.xml",
  "robots.txt",
  "assets/main.css",
  "assets/app.js",
  "disclosure/index.html",
  "assets/images/hero-desk.webp"
];
const products = JSON.parse(fs.readFileSync(path.join(ROOT, "data/products.json"), "utf8"));
const kits = JSON.parse(fs.readFileSync(path.join(ROOT, "data/kits.json"), "utf8"));
for (const p of products) requiredFiles.push(`assets/images/${p.image}`);
for (const k of kits) requiredFiles.push(`assets/images/${k.image}`);
requiredFiles.push("pinterest-feed.xml");
for (let i = 1; i <= 28; i++) {
  requiredFiles.push(`assets/pins/pin-${String(i).padStart(2, "0")}.jpg`);
}

for (const f of requiredFiles) {
  if (!fs.existsSync(path.join(DIST, f))) {
    errors.push(`Missing required build file: dist/${f}`);
  }
}

if (config.googleVerificationFile) {
  const gvPath = path.join(DIST, config.googleVerificationFile);
  if (!fs.existsSync(gvPath)) {
    errors.push(`Missing Google verification file: dist/${config.googleVerificationFile}`);
  } else {
    const gvContent = fs.readFileSync(gvPath, "utf8").trim();
    if (gvContent !== `google-site-verification: ${config.googleVerificationFile}`) {
      errors.push(`Invalid content in dist/${config.googleVerificationFile}`);
    }
  }
}

if (config.customDomain) {
  const cnamePath = path.join(DIST, "CNAME");
  if (!fs.existsSync(cnamePath)) {
    errors.push("Missing custom domain CNAME file: dist/CNAME");
  } else {
    const cnameVal = fs.readFileSync(cnamePath, "utf8").trim();
    if (cnameVal !== config.customDomain.trim()) {
      errors.push(`Invalid dist/CNAME content: expected "${config.customDomain.trim()}", got "${cnameVal}"`);
    }
  }
}

const rssPath = path.join(DIST, "pinterest-feed.xml");
if (fs.existsSync(rssPath)) {
  const rssText = fs.readFileSync(rssPath, "utf8");
  if (!rssText.includes('<rss version="2.0"')) {
    errors.push("pinterest-feed.xml missing <rss version=\"2.0\"");
  }
  for (let i = 1; i <= 28; i++) {
    const pName = `assets/pins/pin-${String(i).padStart(2, "0")}.jpg`;
    if (!rssText.includes(pName)) {
      errors.push(`pinterest-feed.xml missing ${pName}`);
    }
  }
}

const htmlFiles = walkHtml(DIST).filter((f) => !/^google[a-f0-9]+\.html$/i.test(path.basename(f)));
if (htmlFiles.length < 37) {
  errors.push(`Expected at least 37 HTML pages, found ${htmlFiles.length}`);
}

const requiredAmazonDisclosure = `As an Amazon Associate, ${config.brand} earns from qualifying purchases.`;
const expectedTagParam = `tag=${encodeURIComponent(config.amazonTag)}`;

for (const file of htmlFiles) {
  const rel = path.relative(DIST, file).replaceAll("\\", "/");
  const html = fs.readFileSync(file, "utf8");

  // 2. Check Amazon Associates exact disclosure
  if (!html.includes(requiredAmazonDisclosure)) {
    errors.push(`${rel}: missing exact Amazon Associate disclosure string.`);
  }

  // 3. Check no _ownerNote leakage
  if (html.includes("_ownerNote")) {
    errors.push(`${rel}: leaked internal _ownerNote field.`);
  }

  // 4. Check no static exact retail prices on gear pages
  if (rel.startsWith("gear/") && /\$\d+\.\d{2}/.test(html)) {
    errors.push(`${rel}: contains forbidden exact dollar price format ($XX.XX) on Amazon gear page.`);
  }

  // 5. Validate JSON-LD blocks
  const ldMatches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  for (const m of ldMatches) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      errors.push(`${rel}: invalid JSON-LD block (${e.message}).`);
    }
  }

  // 6. Validate internal relative href/src + Amazon tag param
  const attrMatches = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)];
  for (const m of attrMatches) {
    const rawTarget = m[1];
    if (rawTarget.startsWith("http://") || rawTarget.startsWith("https://")) {
      if (rawTarget.includes(config.amazonDomain || "amazon.com") && !rawTarget.includes(expectedTagParam)) {
        errors.push(`${rel}: Amazon link missing ${expectedTagParam} -> ${rawTarget}`);
      }
      continue;
    }
    if (rawTarget.startsWith("#") || rawTarget.startsWith("mailto:")) continue;
    if (rawTarget.startsWith("/")) {
      errors.push(`${rel}: root-relative URL "${rawTarget}" breaks GitHub Pages sub-path hosting; use depth-relative path.`);
      continue;
    }
    const cleanRel = rawTarget.split("#")[0].split("?")[0];
    if (/(?:^|\/)index\.html$/i.test(cleanRel)) {
      errors.push(`${rel}: non-canonical internal link "${rawTarget}"; use trailing-slash folder URL instead of index.html.`);
      continue;
    }
    const resolved = path.resolve(path.dirname(file), cleanRel);
    if (!fs.existsSync(resolved)) {
      errors.push(`${rel}: broken relative link "${rawTarget}" -> ${resolved}`);
    } else if (fs.statSync(resolved).isDirectory() && !fs.existsSync(path.join(resolved, "index.html"))) {
      errors.push(`${rel}: broken directory link "${rawTarget}" (missing index.html) -> ${resolved}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`QA Verification FAILED with ${errors.length} error(s):`);
  for (const err of errors) console.error(" - " + err);
  process.exit(1);
}

console.log(`QA Verification PASSED: ${htmlFiles.length} HTML pages checked, 0 broken links, 0 compliance errors.`);
