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
  { path: "/links/", mustContain: "Resource Hub" },
  { path: "/sitemap.xml", mustContain: "<urlset" },
  { path: "/google99b73748a3902008.html", mustContain: "google-site-verification: google99b73748a3902008.html" }
];

try {
  for (const r of routes) {
    const res = await fetch(`${base}${r.path}`);
    assert.equal(res.status, 200, `Expected 200 for ${r.path}, got ${res.status}`);
    const body = await res.text();
    assert.ok(body.includes(r.mustContain), `Expected "${r.mustContain}" in ${r.path}`);
    console.log(`SMOKE PASS: ${r.path} -> HTTP 200`);
  }
  const imgRoutes = ["/assets/images/hero-desk.webp", "/assets/images/prod-fifine-k688-mic.webp"];
  for (const imgPath of imgRoutes) {
    const res = await fetch(`${base}${imgPath}`);
    assert.equal(res.status, 200, `Expected 200 for ${imgPath}, got ${res.status}`);
    assert.ok((res.headers.get("content-type") || "").includes("image/webp"), `Expected image/webp for ${imgPath}`);
    const buf = Buffer.from(await res.arrayBuffer());
    assert.ok(buf.byteLength > 5000, `Expected ${imgPath} > 5KB, got ${buf.byteLength}`);
    console.log(`SMOKE PASS: ${imgPath} -> HTTP 200 (${buf.byteLength} bytes)`);
  }
} finally {
  await new Promise((resolve) => server.close(resolve));
}

console.log(`All ${routes.length + 2} HTTP smoke tests passed.`);
