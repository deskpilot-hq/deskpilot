import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const config = JSON.parse(fs.readFileSync(path.join(ROOT, "config/site.json"), "utf8"));
const base = (config.baseUrl || "https://deskpilot-hq.github.io/deskpilot").replace(/\/$/, "");

const requiredAmazonDisclosure = `As an Amazon Associate, ${config.brand} earns from qualifying purchases.`;
const amazonTagParam = `tag=${encodeURIComponent(config.amazonTag)}`;

const checks = [
  {
    path: "/",
    mustContain: [
      amazonTagParam,
      requiredAmazonDisclosure,
      ...(config.pinterestVerifyCode ? [config.pinterestVerifyCode] : [])
    ]
  },
  { path: "/gear/", mustContain: [amazonTagParam] },
  { path: "/deals/", mustContain: ["Buy on AliExpress", "s.click.aliexpress.com"] },
  {
    path: "/software/",
    mustContain: [
      config.saasLinks?.elevenlabs?.url || "",
      config.saasLinks?.customgpt?.url || ""
    ].filter(Boolean)
  },
  { path: "/links/", mustContain: [amazonTagParam, ...(config.aliexpressUrl ? [config.aliexpressUrl] : [])] },
  { path: "/finder/", mustContain: ["Setup Finder"] },
  { path: "/sitemap.xml", mustContain: ["<urlset", "<loc>"] },
  { path: "/pinterest-feed.xml", mustContain: ['<rss version="2.0"', "<item>"] },
  ...(config.googleVerificationFile
    ? [
        {
          path: `/${config.googleVerificationFile}`,
          mustContain: [`google-site-verification: ${config.googleVerificationFile}`]
        }
      ]
    : [])
];

const failures = [];
let sitemapUrls = 0;
let rssPins = 0;

for (const c of checks) {
  const url = `${base}${c.path}`;
  const t0 = Date.now();
  try {
    const res = await fetch(url, { headers: { "User-Agent": "DeskPilot-Monitor/1.0" } });
    const ms = Date.now() - t0;
    const body = await res.text();
    if (res.status !== 200) {
      failures.push(`${url} -> HTTP ${res.status}`);
      console.log(`FAIL ${c.path} -> HTTP ${res.status} (${ms}ms)`);
      continue;
    }
    const missing = c.mustContain.filter((s) => !body.includes(s));
    if (missing.length > 0) {
      failures.push(`${url} missing: ${missing.join(", ")}`);
      console.log(`FAIL ${c.path} -> HTTP 200 (${ms}ms) missing ${missing.length} assertion(s)`);
      continue;
    }
    if (c.path === "/sitemap.xml") {
      sitemapUrls = (body.match(/<loc>/g) || []).length;
    }
    if (c.path === "/pinterest-feed.xml") {
      rssPins = (body.match(/<item>/g) || []).length;
    }
    console.log(`PASS ${c.path} -> HTTP 200 (${ms}ms)`);
  } catch (err) {
    const ms = Date.now() - t0;
    failures.push(`${url} -> ${err.message}`);
    console.log(`FAIL ${c.path} -> ${err.message} (${ms}ms)`);
  }
}

console.log(`Summary: ${checks.length - failures.length}/${checks.length} live endpoints healthy | Sitemap URLs: ${sitemapUrls} | Pinterest RSS Pins: ${rssPins}`);

if (failures.length > 0) {
  console.error("Live Monitor FAILED:");
  for (const f of failures) console.error(" - " + f);
  process.exit(1);
}
