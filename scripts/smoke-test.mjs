import assert from "node:assert/strict";
import { createStaticServer } from "./serve.mjs";

const server = createStaticServer();

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

const routes = [
  { path: "/", mustContain: "DeskPilot" },
  { path: "/gear/", mustContain: "Curated Desk Gear" },
  { path: "/software/", mustContain: "AI &amp; SaaS Productivity Stack" },
  { path: "/kits/minimalist-remote-desk/", mustContain: "Minimalist Remote Desk Kit" },
  { path: "/guides/minimalist-remote-desk-setup-guide/", mustContain: "Frequently Asked Questions" },
  { path: "/finder/", mustContain: "30-Second Desk" },
  { path: "/deals/", mustContain: "Deal of the Day" },
  { path: "/guides/best-tech-desk-upgrades-under-50/", mustContain: "Under $50" },
  { path: "/links/", mustContain: "Resource Hub" },
  { path: "/sitemap.xml", mustContain: "<urlset" },
  { path: "/pinterest-feed.xml", mustContain: '<rss version="2.0"' },
  { path: "/google99b73748a3902008.html", mustContain: "google-site-verification: google99b73748a3902008.html" }
];

const imgRoutes = [
  { path: "/assets/images/hero-desk.webp", type: "image/webp", minBytes: 5000 },
  { path: "/assets/images/prod-fifine-k688-mic.webp", type: "image/webp", minBytes: 5000 },
  { path: "/assets/pins/pin-01.jpg", type: "image/jpeg", minBytes: 40000 }
];

try {
  for (const r of routes) {
    const res = await fetch(`${base}${r.path}`);
    assert.equal(res.status, 200, `Expected 200 for ${r.path}, got ${res.status}`);
    const body = await res.text();
    assert.ok(body.includes(r.mustContain), `Expected "${r.mustContain}" in ${r.path}`);
    console.log(`SMOKE PASS: ${r.path} -> HTTP 200`);
  }
  for (const img of imgRoutes) {
    const res = await fetch(`${base}${img.path}`);
    assert.equal(res.status, 200, `Expected 200 for ${img.path}, got ${res.status}`);
    assert.ok((res.headers.get("content-type") || "").includes(img.type), `Expected ${img.type} for ${img.path}`);
    const buf = Buffer.from(await res.arrayBuffer());
    assert.ok(buf.byteLength > img.minBytes, `Expected ${img.path} > ${img.minBytes}B, got ${buf.byteLength}`);
    console.log(`SMOKE PASS: ${img.path} -> HTTP 200 (${buf.byteLength} bytes)`);
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}

console.log(`All ${routes.length + imgRoutes.length} HTTP smoke tests passed.`);
