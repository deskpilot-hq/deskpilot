import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderIllustration } from "../src/templates/illustrations.mjs";
import { renderLayout, escapeHtml, amazonUrl, saasUrl, prefixForDepth } from "../src/templates/layout.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");

function readJson(relPath) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8"));
}

function writeOut(relPath, content) {
  const full = path.join(DIST, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, "utf8");
}

function productCard(p, depth, config) {
  const root = prefixForDepth(depth);
  const photoHtml = p.image
    ? `<a href="${root}gear/${escapeHtml(p.slug)}/" class="card-photo">
        <img src="${root}assets/images/${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" loading="lazy">
        <span class="photo-badge">${escapeHtml(p.badge)}</span>
      </a>`
    : `<div class="card-art">${renderIllustration(p.illustrationType, "#0F766E")}</div>`;

  return `
  <article class="card" data-item-card data-cat="${escapeHtml(p.category)}" data-tier="${escapeHtml(p.priceTier)}" data-search="${escapeHtml(`${p.name} ${p.bestFor} ${p.categoryLabel} ${(p.keywords || []).join(" ")}`)}">
    ${photoHtml}
    <div class="badge-row">
      <span class="badge badge-amber">${escapeHtml(p.tierLabel)} (${escapeHtml(p.priceTier)})</span>
      <span class="rating-pill">&#9733; ${escapeHtml(p.rating)}/5</span>
      <span class="badge">${escapeHtml(p.categoryLabel)}</span>
    </div>
    <h3><a href="${root}gear/${escapeHtml(p.slug)}/" style="color:var(--ink);">${escapeHtml(p.name)}</a></h3>
    <p style="margin:0;color:var(--muted);font-size:0.9rem;">${escapeHtml(p.bestFor)}</p>
    <div class="price-box">
      <span class="price-range">${escapeHtml(p.approxRange || p.tierLabel)}</span>
      <span class="price-note">Live price varies on Amazon</span>
    </div>
    <div class="card-actions">
      <a class="btn btn-amazon btn-sm" href="${escapeHtml(amazonUrl(p, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="amazon" data-track-id="${escapeHtml(p.id)}">Check Price on Amazon</a>
      <a class="btn btn-outline btn-sm" href="${root}gear/${escapeHtml(p.slug)}/">Details</a>
    </div>
  </article>`;
}

function softwareCard(s, depth, config) {
  const root = prefixForDepth(depth);
  return `
  <article class="card" data-item-card data-cat="${escapeHtml(s.category)}" data-search="${escapeHtml(`${s.name} ${s.tagline} ${s.bestFor} ${s.categoryLabel} ${(s.keywords || []).join(" ")}`)}">
    <div class="card-art card-art-saas">${renderIllustration(s.illustrationType, "#4338CA")}</div>
    <div class="badge-row">
      <span class="badge badge-indigo">${escapeHtml(s.categoryLabel)}</span>
      <span class="badge">${escapeHtml(s.badge)}</span>
    </div>
    <h3><a href="${root}software/${escapeHtml(s.slug)}/" style="color:var(--ink);">${escapeHtml(s.name)}</a></h3>
    <p style="margin:0;color:var(--muted);font-size:0.9rem;">${escapeHtml(s.tagline)}</p>
    <div class="price-box">
      <span class="price-range" style="font-size:0.86rem;">${escapeHtml(s.priceHint || s.pricingModel)}</span>
    </div>
    <div class="card-actions">
      <a class="btn btn-saas btn-sm" href="${escapeHtml(saasUrl(s, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="saas" data-track-id="${escapeHtml(s.id)}">${escapeHtml(s.ctaText)}</a>
      <a class="btn btn-outline btn-sm" href="${root}software/${escapeHtml(s.slug)}/">Review</a>
    </div>
  </article>`;
}

function pickFeaturedDeals(deals, limit = 8) {
  const depts = ["desk", "electronics", "tools", "sports", "apparel"];
  const buckets = depts.map((d) => deals.filter((x) => x.category === d));
  const out = [];
  let idx = 0;
  while (out.length < limit) {
    let added = false;
    for (const b of buckets) {
      if (idx < b.length && out.length < limit) {
        out.push(b[idx]);
        added = true;
      }
    }
    if (!added) break;
    idx++;
  }
  return out;
}

function pickDealOfTheDay(deals = []) {
  if (!deals.length) return null;
  const parseNum = (v) => Number(String(v || "").replace(/[^0-9.]/g, "")) || 0;
  const scored = deals.map((d) => {
    const price = parseNum(d.salePrice);
    const disc = parseNum(d.discount);
    const orders = Number(d.orders || 0);
    const eligible = price > 0 && price <= 85 && disc >= 30;
    const score = (eligible ? 1000 : 0) + disc * Math.log10(orders + 10);
    return { d, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.d || deals[0];
}

function dealOfTheDayCard(d, syncedDate, baseHref = "") {
  if (!d) return "";
  const metaBits = [
    d.orders ? `${Number(d.orders).toLocaleString("en-US")}+ orders` : "",
    d.rating ? `${d.rating} positive` : "",
    syncedDate ? `Synced ${syncedDate}` : ""
  ].filter(Boolean).join(" · ");
  return `
  <article class="dp-dotd-card" aria-label="Deal of the Day">
    <a href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" class="dp-dotd-media" data-track-kind="aliexpress" data-track-id="dotd-${escapeHtml(d.id)}" data-track-label="Deal of the Day">
      <img src="${escapeHtml(d.imageUrl)}" alt="${escapeHtml(d.title)}" referrerpolicy="no-referrer" loading="lazy">
      ${d.discount ? `<span class="photo-badge">-${escapeHtml(d.discount)} OFF</span>` : `<span class="photo-badge">Top Pick</span>`}
    </a>
    <div class="dp-dotd-body">
      <div class="badge-row">
        <span class="badge" style="background:linear-gradient(135deg,#F43F5E,#FB7185);color:#fff;">DEAL OF THE DAY</span>
        <span class="badge" style="background:var(--rose-soft);color:var(--rose-ink);">${escapeHtml(d.categoryLabel)}</span>
        ${metaBits ? `<span class="badge">${escapeHtml(metaBits)}</span>` : ""}
      </div>
      <h3><a href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" style="color:var(--ink);" data-track-kind="aliexpress" data-track-id="dotd-${escapeHtml(d.id)}" data-track-label="Deal of the Day">${escapeHtml(d.title)}</a></h3>
      <div class="dp-dotd-price">
        <span class="price-range" style="font-size:1.2rem;">${escapeHtml(d.salePrice)}</span>
        ${d.originalPrice ? `<s style="color:var(--muted);font-size:0.9rem;">${escapeHtml(d.originalPrice)}</s>` : ""}
        <span class="price-note">Live verified price via AliExpress API</span>
      </div>
      <div class="btn-row" style="margin-top:4px;">
        <a class="btn btn-aliexpress" href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="dotd-${escapeHtml(d.id)}" data-track-label="Deal of the Day">Grab Today's Top Deal &rarr;</a>
        ${baseHref ? `<a class="btn btn-outline btn-sm" href="${baseHref}">See All Deals</a>` : ""}
      </div>
    </div>
  </article>`;
}

function aliexpressDealCard(d, syncedDate) {
  const shortTitle = d.title.length > 74 ? `${d.title.slice(0, 71).trim()}...` : d.title;
  const priceNum = Number(String(d.salePrice || "").replace(/[^0-9.]/g, "")) || 0;
  const discNum = Number(String(d.discount || "").replace(/[^0-9.]/g, "")) || 0;
  const ordersNum = Number(d.orders || 0);
  const metaBits = [
    d.orders ? `${Number(d.orders).toLocaleString("en-US")}+ orders` : "",
    d.rating ? `${d.rating} positive` : ""
  ].filter(Boolean).join(" · ");
  return `
  <article class="card" data-item-card data-cat="${escapeHtml(d.category)}" data-price="${priceNum}" data-discount="${discNum}" data-orders="${ordersNum}" data-search="${escapeHtml(`${d.title} ${d.categoryLabel}`)}">
    <a href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" class="card-photo" data-track-kind="aliexpress" data-track-id="ae-${escapeHtml(d.id)}">
      <img src="${escapeHtml(d.imageUrl)}" alt="${escapeHtml(shortTitle)}" referrerpolicy="no-referrer" loading="lazy">
      ${d.discount ? `<span class="photo-badge">-${escapeHtml(d.discount)} OFF</span>` : `<span class="photo-badge">Live Deal</span>`}
    </a>
    <div class="badge-row">
      <span class="badge" style="background:var(--rose-soft);color:var(--rose-ink);">${escapeHtml(d.categoryLabel)}</span>
      ${metaBits ? `<span class="badge">${escapeHtml(metaBits)}</span>` : ""}
    </div>
    <h3><a href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" style="color:var(--ink);" data-track-kind="aliexpress" data-track-id="ae-${escapeHtml(d.id)}">${escapeHtml(shortTitle)}</a></h3>
    <div class="price-box">
      <span class="price-range">${escapeHtml(d.salePrice)}${d.originalPrice ? ` <s style="font-weight:500;color:var(--muted);font-size:0.8rem;">${escapeHtml(d.originalPrice)}</s>` : ""}</span>
      <span class="price-note">Synced ${escapeHtml(syncedDate || "today")}</span>
    </div>
    <div class="card-actions">
      <a class="btn btn-aliexpress btn-sm" href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="ae-${escapeHtml(d.id)}">Buy on AliExpress &rarr;</a>
    </div>
  </article>`;
}

function newsletterSection(depth) {
  const root = prefixForDepth(depth);
  return `
  <section class="section">
    <div class="container">
      <div class="newsletter-box">
        <div>
          <span class="badge" style="background:rgba(255,255,255,0.14);color:#5EEAD4;">Free Weekly Desk &amp; AI Digest</span>
          <h2 style="margin-top:10px;">Get the 15-Minute Desk Upgrade &amp; AI Stack Checklist</h2>
          <p>One concise email a week covering ergonomic desk gear picks, AI workflow shortcuts, and verified creator setups. Zero spam.</p>
        </div>
        <div>
          <form class="newsletter-form" id="dp-newsletter-form">
            <input class="input" type="email" name="email" placeholder="you@domain.com" required aria-label="Email address">
            <button class="btn btn-amazon" type="submit">Send Checklist</button>
          </form>
          <div id="dp-newsletter-status"></div>
          <p style="font-size:0.78rem;margin-top:8px;color:#94A3B8;">Instant access included. Read our <a href="${root}privacy/" style="color:#5EEAD4;">Privacy Policy</a>.</p>
        </div>
      </div>
    </div>
  </section>`;
}

export function buildSite() {
  const started = Date.now();
  const config = readJson("config/site.json");
  const products = readJson("data/products.json");
  const software = readJson("data/software.json");
  const kits = readJson("data/kits.json");
  const guides = readJson("data/guides.json");
  const aeDealsPath = path.join(ROOT, "data/aliexpress-deals.json");
  const aeData = fs.existsSync(aeDealsPath) ? JSON.parse(fs.readFileSync(aeDealsPath, "utf8")) : { updatedAt: "", deals: [] };
  const aliexpressDeals = Array.isArray(aeData.deals) ? aeData.deals : [];
  const aeSyncedDate = aeData.updatedAt ? aeData.updatedAt.slice(0, 10) : "";

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(path.join(DIST, "assets", "images"), { recursive: true });

  fs.copyFileSync(path.join(ROOT, "src/styles/main.css"), path.join(DIST, "assets/main.css"));
  fs.copyFileSync(path.join(ROOT, "src/scripts/app.js"), path.join(DIST, "assets/app.js"));
  const imgSrcDir = path.join(ROOT, "src/images");
  if (fs.existsSync(imgSrcDir)) {
    for (const imgFile of fs.readdirSync(imgSrcDir)) {
      fs.copyFileSync(path.join(imgSrcDir, imgFile), path.join(DIST, "assets/images", imgFile));
    }
  }
  const pinSrcDir = path.join(ROOT, "marketing/pinterest-images");
  if (fs.existsSync(pinSrcDir)) {
    fs.mkdirSync(path.join(DIST, "assets", "pins"), { recursive: true });
    for (const pinFile of fs.readdirSync(pinSrcDir)) {
      if (pinFile.endsWith(".jpg")) {
        fs.copyFileSync(path.join(pinSrcDir, pinFile), path.join(DIST, "assets/pins", pinFile));
      }
    }
  }
  writeOut(".nojekyll", "");
  writeOut(
    "favicon.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#5EEAD4"/><stop offset="100%" stop-color="#818CF8"/></linearGradient></defs><rect width="64" height="64" rx="16" fill="url(#g)"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="800" font-size="26" fill="#1E1B4B">DP</text></svg>\n`
  );

  const productById = Object.fromEntries(products.map((p) => [p.id, p]));
  const softwareById = Object.fromEntries(software.map((s) => [s.id, s]));

  // Safe public client catalog (strictly omits _ownerNote)
  const catalogPayload = {
    formEndpoint: config.formEndpoint || "",
    newsletterUrl: config.newsletterUrl || "",
    products: products.map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      category: p.category,
      categoryLabel: p.categoryLabel,
      priceTier: p.priceTier,
      tierLabel: p.tierLabel,
      approxRange: p.approxRange || p.tierLabel,
      image: p.image || "",
      bestFor: p.bestFor,
      keywords: p.keywords,
      affiliateUrl: amazonUrl(p, config)
    })),
    software: software.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      category: s.category,
      categoryLabel: s.categoryLabel,
      tagline: s.tagline,
      bestFor: s.bestFor,
      ctaText: s.ctaText,
      keywords: s.keywords,
      affiliateUrl: saasUrl(s, config)
    })),
    deals: aliexpressDeals.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      categoryLabel: d.categoryLabel,
      priceUsd: Number(String(d.salePrice || "").replace(/[^0-9.]/g, "")) || 0,
      discPct: Number(String(d.discount || "").replace(/[^0-9.]/g, "")) || 0,
      orders: Number(d.orders || 0),
      url: d.promotionLink
    })),
    kits: kits.map((k) => ({ slug: k.slug, title: k.title }))
  };

  const siteUrls = ["/"];
  let pageCount = 0;

  function emitPage(relOut, opts) {
    writeOut(relOut, renderLayout({ ...opts, config, catalogPayload }));
    pageCount++;
  }

  // 1. Home Page
  const cleanBase = (config.baseUrl || "https://YOUR-GITHUB-USERNAME.github.io/deskpilot").replace(/\/$/, "");
  emitPage("index.html", {
    title: `${config.brand} — ${config.tagline}`,
    description: config.description,
    depth: 0,
    activeNav: "home",
    canonicalPath: "/",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: config.brand,
        url: cleanBase,
        description: config.description
      }
    ],
    bodyHtml: `
      <section class="hero">
        <div class="container hero-grid">
          <div>
            <span class="eyebrow">Multi-Department Gear &amp; AI Workflow Storefront</span>
            <h1>Build a Smarter Desk &amp; Everyday Kit &mdash; Without Wasting Hours Comparing Specs</h1>
            <p class="lead">DeskPilot tests and curates standout essentials across Electronics, Durable Clothing, Home &amp; Tech Tools, Fitness &amp; Recovery, and Desk Setups&mdash;paired with high-leverage AI tools.</p>
            <div class="btn-row">
              <a class="btn btn-primary" href="./gear/">Shop ${products.length} Verified Picks &rarr;</a>
              ${aliexpressDeals.length ? `<a class="btn btn-aliexpress" href="./deals/">Today's ${aliexpressDeals.length} Live Deals &rarr;</a>` : ""}
            </div>
            <div class="dp-hero-secondary-links">
              <a href="./finder/">Try the 30-Sec Setup Finder &rarr;</a>
              <a href="./software/">Explore AI &amp; SaaS Stack &rarr;</a>
            </div>
            <div class="dp-trust-strip" aria-label="DeskPilot quality guarantees">
              <span class="dp-trust-item">Verified Specs &amp; Trade-Offs</span>
              <span class="dp-trust-item">Live AliExpress API Pricing</span>
              <span class="dp-trust-item">Zero Sponsored Placements</span>
              <span class="dp-trust-item">Updated Daily</span>
            </div>
          </div>
          <div class="hero-photo-card">
            <div class="hero-photo-wrap">
              <img src="./assets/images/hero-desk.webp" alt="DeskPilot curated electronics, tools, apparel, sports, and desk setup picks" fetchpriority="high">
            </div>
            <div class="hero-photo-caption">
              <div class="badge-row">
                <span class="badge badge-teal">${products.length} Curated Amazon Picks</span>
                <span class="badge badge-indigo">${software.length} AI &amp; SaaS Tools</span>
              </div>
              <div style="font-size:0.9rem;color:var(--muted);">5 Departments · Clear Price Ranges · <strong>24/7 Smart Advisor</strong> below.</div>
            </div>
          </div>
        </div>
      </section>

      <section class="section" style="padding-bottom:14px;">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Browse by Department</h2>
              <p class="section-sub">Jump straight to the category you need today.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="./gear/">View Full Catalog &rarr;</a>
          </div>
          <div class="grid-4" style="grid-template-columns:repeat(auto-fit,minmax(195px,1fr));">
            <a class="card" href="./gear/?cat=electronics" style="text-decoration:none;">
              <span class="badge badge-indigo">Electronics</span>
              <h3 style="margin:2px 0;">Headphones &amp; Power</h3>
              <span style="font-size:0.86rem;color:var(--muted);">ANC audio, 200W chargers &amp; docks &rarr;</span>
            </a>
            <a class="card" href="./gear/?cat=apparel" style="text-decoration:none;">
              <span class="badge badge-teal">Clothing &amp; Apparel</span>
              <h3 style="margin:2px 0;">Everyday Wear</h3>
              <span style="font-size:0.86rem;color:var(--muted);">Packable rain shells &amp; heavy tees &rarr;</span>
            </a>
            <a class="card" href="./gear/?cat=tools" style="text-decoration:none;">
              <span class="badge badge-amber">Tools &amp; EDC</span>
              <h3 style="margin:2px 0;">DIY &amp; Tech Repair</h3>
              <span style="font-size:0.86rem;color:var(--muted);">20V cordless drills &amp; 64-bit kits &rarr;</span>
            </a>
            <a class="card" href="./gear/?cat=sports" style="text-decoration:none;">
              <span class="badge badge-teal">Sports &amp; Fitness</span>
              <h3 style="margin:2px 0;">Home Gym &amp; Recovery</h3>
              <span style="font-size:0.86rem;color:var(--muted);">Adjustable weights &amp; Theragun &rarr;</span>
            </a>
            <a class="card" href="./gear/?cat=ergonomics" style="text-decoration:none;">
              <span class="badge badge-amber">Desk &amp; Creator</span>
              <h3 style="margin:2px 0;">Mics, Arms &amp; Lights</h3>
              <span style="font-size:0.86rem;color:var(--muted);">Monitor bars, arms &amp; studio mics &rarr;</span>
            </a>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Complete Hybrid Setup Kits</h2>
              <p class="section-sub">Start with a proven desk + software blueprint tailored to your daily work.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="./kits/">View All 4 Kits &rarr;</a>
          </div>
          <div class="grid-2">
            ${kits.map((k) => `
              <article class="card">
                ${k.image ? `<a href="./kits/${escapeHtml(k.slug)}/" class="kit-photo"><img src="./assets/images/${escapeHtml(k.image)}" alt="${escapeHtml(k.title)}" loading="lazy"><span class="photo-badge">${escapeHtml(k.heroTag)}</span></a>` : ""}
                <div class="badge-row">
                  <span class="badge badge-teal">${escapeHtml(k.heroTag)}</span>
                  <span class="badge">${escapeHtml(k.budgetLabel)}</span>
                </div>
                <h3><a href="./kits/${escapeHtml(k.slug)}/" style="color:var(--ink);">${escapeHtml(k.title)}</a></h3>
                <p style="margin:0;color:var(--muted);">${escapeHtml(k.subtitle)}</p>
                <div class="meta-line">
                  <span>Includes <strong>${k.productIds.length} hardware</strong> + <strong>${k.softwareIds.length} AI tools</strong></span>
                  <span>For: ${escapeHtml(k.audience)}</span>
                </div>
                <div class="card-actions">
                  <a class="btn btn-primary btn-sm" href="./kits/${escapeHtml(k.slug)}/">Open Full Blueprint</a>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      </section>

      ${aliexpressDeals.length ? `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Live AliExpress Hot Deals (Updated Daily)</h2>
              <p class="section-sub">Trending global gear synced directly via the AliExpress Affiliate API with daily verified pricing${aeSyncedDate ? ` (${escapeHtml(aeSyncedDate)})` : ""}.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="./deals/">Explore All ${aliexpressDeals.length} Deals &rarr;</a>
          </div>
          ${dealOfTheDayCard(pickDealOfTheDay(aliexpressDeals), aeSyncedDate, "./deals/")}
          <div class="grid-4">
            ${pickFeaturedDeals(aliexpressDeals, 8).map((d) => aliexpressDealCard(d, aeSyncedDate)).join("")}
          </div>
        </div>
      </section>` : ""}

      <section class="section" style="background:#fff;border-top:1px solid var(--border);border-bottom:1px solid var(--border);">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>Featured Picks Across All Departments</h2>
              <p class="section-sub">Electronics, Apparel, Tools, Sports &amp; Desk Gear selected for durability and value.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="./gear/">Browse All ${products.length} Products &rarr;</a>
          </div>
          <div class="grid-3">
            ${[
              productById["sony-wh1000xm5"],
              productById["columbia-watertight-jacket"],
              productById["dewalt-20v-cordless-drill"],
              productById["bowflex-selecttech-552"],
              productById["fifine-k688-mic"],
              productById["benq-screenbar-halo"]
            ].filter(Boolean).map((p) => productCard(p, 0, config)).join("")}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>High-Leverage AI &amp; SaaS Stack</h2>
              <p class="section-sub">Curated AI voice narration and 24/7 AI assistant tools built for creators and solo builders.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="./software/">Explore All ${software.length} Tools &rarr;</a>
          </div>
          <div class="${software.length <= 2 ? "grid-2" : software.length === 3 ? "grid-3" : "grid-4"}">
            ${software.slice(0, 4).map((s) => softwareCard(s, 0, config)).join("")}
          </div>
        </div>
      </section>

      <section class="section" style="padding-top:10px;">
        <div class="container">
          <div class="section-head">
            <div>
              <h2>In-Depth Buying Guides</h2>
              <p class="section-sub">Clear comparisons and step-by-step checklists with zero fluff.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="./guides/">All Guides &rarr;</a>
          </div>
          <div class="grid-3">
            ${[...guides.slice(-3).reverse(), ...guides.slice(0, 3)].map((g) => `
              <article class="card">
                <div class="badge-row">
                  <span class="badge badge-teal">${escapeHtml(g.category)}</span>
                  <span class="badge">${escapeHtml(g.readTime)}</span>
                </div>
                <h3><a href="./guides/${escapeHtml(g.slug)}/" style="color:var(--ink);">${escapeHtml(g.title)}</a></h3>
                <p style="margin:0;color:var(--muted);font-size:0.92rem;">${escapeHtml(g.description)}</p>
                <div class="card-actions">
                  <a class="btn btn-outline btn-sm" href="./guides/${escapeHtml(g.slug)}/">Read Guide &rarr;</a>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      </section>

      ${newsletterSection(0)}
    `
  });

  // 2. Gear Index & Product Pages
  siteUrls.push("/gear/");
  emitPage("gear/index.html", {
    title: "All Curated Gear — Electronics, Apparel, Tools, Sports & Desk",
    description: "Compare top-rated Electronics, Clothing & Apparel, Tools & EDC, Sports & Fitness, and Desk Setup gear across budget and pro tiers.",
    depth: 1,
    activeNav: "gear",
    canonicalPath: "/gear/",
    bodyHtml: `
      <section class="section">
        <div class="container">
          <div class="breadcrumbs"><a href="../">Home</a> / All Gear</div>
          <h1>Curated Gear Across 5 Departments</h1>
          <p class="lead">Filter by department or budget tier across Electronics, Apparel, Tools, Sports &amp; Fitness, and Desk Hardware. Live prices and availability are checked directly on Amazon.</p>
          <div class="filter-bar">
            <input class="input" id="dp-gear-search" type="search" placeholder="Search headphones, jacket, drill, dumbbells, mic, keyboard..." aria-label="Search gear">
            <select id="dp-gear-cat" aria-label="Category filter">
              <option value="all">All Departments</option>
              <option value="electronics">Electronics</option>
              <option value="apparel">Clothing &amp; Apparel</option>
              <option value="tools">Tools &amp; EDC</option>
              <option value="sports">Sports &amp; Fitness</option>
              <option value="ergonomics">Desk Ergonomics</option>
              <option value="lighting-audio">Lighting &amp; Audio</option>
              <option value="peripherals">Peripherals</option>
              <option value="desk-power">Desk &amp; Power</option>
            </select>
            <select id="dp-gear-tier" aria-label="Budget tier filter">
              <option value="all">All Budgets</option>
              <option value="$">Budget Pick ($)</option>
              <option value="$$">Mid-Range ($$)</option>
              <option value="$$$">Pro Tier ($$$)</option>
            </select>
            <span id="dp-filter-count" style="font-size:0.86rem;color:var(--muted);font-weight:600;"></span>
          </div>
          <div class="grid-3" id="dp-gear-grid">
            ${products.map((p) => productCard(p, 1, config)).join("")}
          </div>
        </div>
      </section>
      ${newsletterSection(1)}
    `
  });

  for (const p of products) {
    siteUrls.push(`/gear/${p.slug}/`);
    const pairedTools = (p.pairedSoftwareIds || []).map((id) => softwareById[id]).filter(Boolean);
    const aeDeptMap = { electronics: "electronics", apparel: "apparel", tools: "tools", sports: "sports" };
    const mappedAeCat = aeDeptMap[p.category] || "desk";
    const sameCat = products.filter((x) => x.id !== p.id && x.category === p.category);
    const otherNewest = products.filter((x) => x.id !== p.id && x.category !== p.category).reverse();
    const relatedGear = [...sameCat, ...otherNewest].slice(0, 3);
    const ogImg = p.image ? `${cleanBase}/assets/images/${p.image}` : "";
    emitPage(`gear/${p.slug}/index.html`, {
      title: `${p.name} Review & Setup Guide`,
      description: `${p.summary} Best for: ${p.bestFor}.`,
      depth: 2,
      activeNav: "gear",
      canonicalPath: `/gear/${p.slug}/`,
      ogImage: ogImg,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: p.name,
          description: p.summary,
          category: p.categoryLabel,
          ...(ogImg ? { image: ogImg } : {}),
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: p.rating,
            reviewCount: "140"
          }
        }
      ],
      bodyHtml: `
        <section class="section">
          <div class="container">
            <div class="breadcrumbs"><a href="../../">Home</a> / <a href="../">Desk Gear</a> / ${escapeHtml(p.name)}</div>
            <div class="hero-grid" style="margin-bottom:28px;">
              <div>
                <div class="badge-row" style="margin-bottom:10px;">
                  <span class="badge badge-amber">${escapeHtml(p.tierLabel)} (${escapeHtml(p.priceTier)})</span>
                  <span class="badge badge-teal">${escapeHtml(p.badge)}</span>
                  <span class="badge">${escapeHtml(p.categoryLabel)}</span>
                </div>
                <h1>${escapeHtml(p.name)}</h1>
                <p class="lead">${escapeHtml(p.summary)}</p>
                <p><strong>Best for:</strong> ${escapeHtml(p.bestFor)}</p>
                <div class="price-box" style="max-width:440px;margin-bottom:14px;">
                  <span class="price-range">${escapeHtml(p.approxRange || p.tierLabel)}</span>
                  <span class="price-note">&#9733; ${escapeHtml(p.rating)}/5 · Live price varies on Amazon</span>
                </div>
                <div class="btn-row">
                  <a class="btn btn-amazon" href="${escapeHtml(amazonUrl(p, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="amazon" data-track-id="${escapeHtml(p.id)}">Check Current Price on Amazon &rarr;</a>
                  ${config.aliexpressUrl ? `<a class="btn btn-aliexpress" href="${escapeHtml(config.aliexpressUrl)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="${escapeHtml(p.id)}">Global Deals on AliExpress &rarr;</a>` : ""}
                  <a class="btn btn-outline" href="../../finder/">Match With My Setup</a>
                </div>
                <div class="dp-trust-strip" aria-label="Purchase confidence notes" style="margin-top:14px;padding-top:12px;">
                  <span class="dp-trust-item">Specs Verified</span>
                  <span class="dp-trust-item">Honest Trade-Offs</span>
                  <span class="dp-trust-item">Direct Amazon &amp; Prime Link</span>
                </div>
                <p style="font-size:0.8rem;color:var(--muted);margin-top:10px;">As an Amazon Associate, ${escapeHtml(config.brand)} earns from qualifying purchases. Click through to view live Amazon pricing and Prime availability.</p>
              </div>
              <div class="card-photo" style="border-radius:16px;">
                ${p.image ? `<img src="../../assets/images/${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" fetchpriority="high">` : renderIllustration(p.illustrationType, "#0F766E")}
              </div>
            </div>

            <div class="dp-verdict-box">
              <div class="dp-verdict-body">
                <div class="badge-row">
                  <span class="badge badge-teal">Quick Verdict</span>
                  <span class="badge badge-amber">${escapeHtml(p.badge)}</span>
                  <span class="badge">${escapeHtml(p.tierLabel)}</span>
                </div>
                <h2>Who Should Buy the ${escapeHtml(p.name)}?</h2>
                <p><strong>Best for:</strong> ${escapeHtml(p.bestFor)} &mdash; rated <strong>&#9733; ${escapeHtml(p.rating)}/5</strong> in our ${escapeHtml(p.categoryLabel)} lineup.</p>
              </div>
              <div class="btn-row" style="margin:0;">
                <a class="btn btn-amazon btn-sm" href="${escapeHtml(amazonUrl(p, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="amazon" data-track-id="${escapeHtml(p.id)}-verdict">View Live Price &rarr;</a>
                <a class="btn btn-outline btn-sm" href="../../guides/">Compare Guides</a>
              </div>
            </div>

            <div class="pros-cons" style="margin-bottom:28px;">
              <div class="box-pros">
                <h3>What Stands Out</h3>
                <ul class="clean-list">
                  ${p.pros.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
                </ul>
              </div>
              <div class="box-cons">
                <h3>Trade-Offs to Know</h3>
                <ul class="clean-list">
                  ${p.cons.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
                </ul>
              </div>
            </div>

            <h2>Technical Snapshot</h2>
            <div class="table-wrap" style="margin-bottom:32px;">
              <table>
                <tbody>
                  ${Object.entries(p.specs).map(([k, v]) => `<tr><th style="width:220px;">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`).join("")}
                </tbody>
              </table>
            </div>

            ${pairedTools.length ? `
              <h2>Recommended AI &amp; Software Pairing</h2>
              <p class="section-sub" style="margin-bottom:16px;">Pair this hardware with these tools for maximum daily output:</p>
              <div class="grid-2" style="margin-bottom:28px;">
                ${pairedTools.map((s) => softwareCard(s, 2, config)).join("")}
              </div>
            ` : ""}

            ${aliexpressDeals.length ? `
              <div class="dp-deals-banner">
                <div>
                  <span class="badge" style="background:var(--rose-soft);color:var(--rose-ink);">Live Daily Price Sync</span>
                  <h3 style="margin:6px 0 4px;">Compare Budget Alternatives in ${escapeHtml(p.categoryLabel)}</h3>
                  <p style="margin:0;color:var(--muted);font-size:0.9rem;">Explore live-discounted accessories &amp; global offers updated daily via our AliExpress Deals Hub.</p>
                </div>
                <a class="btn btn-aliexpress btn-sm" href="../../deals/?cat=${escapeHtml(mappedAeCat)}">View Live Deals &rarr;</a>
              </div>
            ` : ""}

            ${relatedGear.length ? `
              <h2>More Curated Gear to Explore</h2>
              <div class="grid-3">
                ${relatedGear.map((r) => productCard(r, 2, config)).join("")}
              </div>
            ` : ""}
          </div>
        </section>
        <div class="dp-sticky-cta" id="dp-sticky-cta" aria-label="Quick purchase link">
          <div class="dp-sticky-meta">
            <strong>${escapeHtml(p.name)}</strong>
            <span>${escapeHtml(p.approxRange || p.tierLabel)} · &#9733; ${escapeHtml(p.rating)}/5</span>
          </div>
          <a class="btn btn-amazon btn-sm" href="${escapeHtml(amazonUrl(p, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="amazon" data-track-id="${escapeHtml(p.id)}">Check Amazon &rarr;</a>
        </div>
      `
    });
  }

  // 3. Software Index & Pages
  siteUrls.push("/software/");
  const softCategories = Array.from(
    new Map(software.map((s) => [s.category, s.categoryLabel])).entries()
  );
  emitPage("software/index.html", {
    title: "AI & SaaS Productivity Stack",
    description: "Curated AI voice narration and 24/7 grounded AI support assistant tools for remote builders and creators.",
    depth: 1,
    activeNav: "software",
    canonicalPath: "/software/",
    bodyHtml: `
      <section class="section">
        <div class="container">
          <div class="breadcrumbs"><a href="../">Home</a> / AI Stack</div>
          <h1>AI &amp; SaaS Productivity Stack</h1>
          <p class="lead">Every tool here solves a concrete bottleneck—from studio AI voiceovers and multilingual dubbing to 24/7 citation-backed customer assistants.</p>
          <div class="filter-bar">
            <input class="input" id="dp-soft-search" type="search" placeholder="Search voice AI, narration, AI agents, support..." aria-label="Search software">
            <select id="dp-soft-cat" aria-label="Software category">
              <option value="all">All Categories</option>
              ${softCategories.map(([cat, label]) => `<option value="${escapeHtml(cat)}">${escapeHtml(label)}</option>`).join("\n              ")}
            </select>
            <span id="dp-filter-count" style="font-size:0.86rem;color:var(--muted);font-weight:600;"></span>
          </div>
          <div class="${software.length <= 2 ? "grid-2" : "grid-3"}" id="dp-soft-grid">
            ${software.map((s) => softwareCard(s, 1, config)).join("")}
          </div>
        </div>
      </section>
      ${newsletterSection(1)}
    `
  });

  for (const s of software) {
    siteUrls.push(`/software/${s.slug}/`);
    const pairedGear = (s.pairedProductIds || []).map((id) => productById[id]).filter(Boolean);
    emitPage(`software/${s.slug}/index.html`, {
      title: `${s.name} Review & Creator Workflow`,
      description: `${s.summary} Pricing model: ${s.pricingModel}.`,
      depth: 2,
      activeNav: "software",
      canonicalPath: `/software/${s.slug}/`,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: s.name,
          applicationCategory: s.categoryLabel,
          operatingSystem: "Web, macOS, Windows",
          description: s.summary
        }
      ],
      bodyHtml: `
        <section class="section">
          <div class="container">
            <div class="breadcrumbs"><a href="../../">Home</a> / <a href="../">AI Stack</a> / ${escapeHtml(s.name)}</div>
            <div class="hero-grid" style="margin-bottom:28px;">
              <div>
                <div class="badge-row" style="margin-bottom:10px;">
                  <span class="badge badge-indigo">${escapeHtml(s.categoryLabel)}</span>
                  <span class="badge badge-teal">${escapeHtml(s.badge)}</span>
                </div>
                <h1>${escapeHtml(s.name)}</h1>
                <p class="lead">${escapeHtml(s.summary)}</p>
                <p><strong>Best for:</strong> ${escapeHtml(s.bestFor)}<br><strong>Pricing:</strong> ${escapeHtml(s.pricingModel)}</p>
                <div class="btn-row">
                  <a class="btn btn-saas" href="${escapeHtml(saasUrl(s, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="saas" data-track-id="${escapeHtml(s.id)}">${escapeHtml(s.ctaText)} &rarr;</a>
                  <a class="btn btn-outline" href="../../finder/">Build Full Stack</a>
                </div>
              </div>
              <div class="card-art" style="min-height:220px;">
                ${renderIllustration(s.illustrationType, "#4338CA")}
              </div>
            </div>

            <div class="pros-cons" style="margin-bottom:28px;">
              <div class="box-pros">
                <h3>Strengths</h3>
                <ul class="clean-list">
                  ${s.pros.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
                </ul>
              </div>
              <div class="box-cons">
                <h3>Considerations</h3>
                <ul class="clean-list">
                  ${s.cons.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}
                </ul>
              </div>
            </div>

            <div class="card" style="margin-bottom:32px;">
              <h3>Top Real-World Use Cases</h3>
              <ul class="clean-list">
                ${s.useCases.map((u) => `<li>${escapeHtml(u)}</li>`).join("")}
              </ul>
            </div>

            ${pairedGear.length ? `
              <h2>Hardware That Pairs Best With ${escapeHtml(s.name)}</h2>
              <div class="grid-3">
                ${pairedGear.map((p) => productCard(p, 2, config)).join("")}
              </div>
            ` : ""}
          </div>
        </section>
        <div class="dp-sticky-cta" id="dp-sticky-cta" aria-label="Quick tool link">
          <div class="dp-sticky-meta">
            <strong>${escapeHtml(s.name)}</strong>
            <span>${escapeHtml(s.categoryLabel)}</span>
          </div>
          <a class="btn btn-saas btn-sm" href="${escapeHtml(saasUrl(s, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="saas" data-track-id="${escapeHtml(s.id)}">${escapeHtml(s.ctaText)} &rarr;</a>
        </div>
      `
    });
  }

  // 3b. Live AliExpress Deals Page (/deals/)
  siteUrls.push("/deals/");
  const aeCategories = Array.from(
    new Map(aliexpressDeals.map((d) => [d.category, d.categoryLabel])).entries()
  );
  emitPage("deals/index.html", {
    title: "Live AliExpress Hot Deals — Synced Daily",
    description: "Trending desk gear, electronics, tools, fitness equipment, and apparel synced daily with live USD prices via the AliExpress Affiliate API.",
    depth: 1,
    activeNav: "deals",
    canonicalPath: "/deals/",
    bodyHtml: `
      <section class="section">
        <div class="container">
          <div class="breadcrumbs"><a href="../">Home</a> / AliExpress Deals</div>
          <h1>Live AliExpress Hot Deals</h1>
          <p class="lead">Trending products fetched directly from the AliExpress Affiliate API across all 5 DeskPilot departments${aeSyncedDate ? ` · Last synced: <strong>${escapeHtml(aeSyncedDate)}</strong>` : ""}.</p>
          ${aliexpressDeals.length ? `
            <div class="dp-pill-row" id="dp-deals-pills" aria-label="Quick department filters">
              <button type="button" class="dp-filter-pill active" data-cat="all">All Deals (${aliexpressDeals.length})</button>
              ${aeCategories.map(([cat, label]) => `<button type="button" class="dp-filter-pill" data-cat="${escapeHtml(cat)}">${escapeHtml(label)}</button>`).join("\n              ")}
            </div>
            <div class="dp-quick-row" id="dp-deals-quick" aria-label="Price and discount filters">
              <button type="button" class="dp-quick-pill active" data-quick="all">All Prices</button>
              <button type="button" class="dp-quick-pill" data-quick="under25">Under $25</button>
              <button type="button" class="dp-quick-pill" data-quick="under50">Under $50</button>
              <button type="button" class="dp-quick-pill" data-quick="off50">50%+ Off</button>
            </div>
            ${dealOfTheDayCard(pickDealOfTheDay(aliexpressDeals), aeSyncedDate)}
            <div class="filter-bar">
              <input class="input" id="dp-deals-search" type="search" placeholder="Search GaN chargers, monitor lights, screwdrivers, fitness..." aria-label="Search AliExpress deals">
              <select id="dp-deals-cat" aria-label="Deal category">
                <option value="all">All Departments</option>
                ${aeCategories.map(([cat, label]) => `<option value="${escapeHtml(cat)}">${escapeHtml(label)}</option>`).join("\n                ")}
              </select>
              <select id="dp-deals-sort" aria-label="Sort deals">
                <option value="featured">Sort: Featured</option>
                <option value="orders">Most Popular (Orders)</option>
                <option value="discount">Biggest Discount (%)</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
              <span id="dp-filter-count" style="font-size:0.86rem;color:var(--muted);font-weight:600;"></span>
            </div>
            <div class="grid-3" id="dp-deals-grid">
              ${aliexpressDeals.map((d) => aliexpressDealCard(d, aeSyncedDate)).join("")}
            </div>
          ` : `
            <div class="card">
              <h3>Global Deals Feed Ready</h3>
              <p style="color:var(--muted);margin:0;">Direct AliExpress deals refresh automatically every day. Browse top global offers directly on AliExpress below:</p>
              ${config.aliexpressUrl ? `<div class="card-actions"><a class="btn btn-aliexpress" href="${escapeHtml(config.aliexpressUrl)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="deals-fallback">Browse AliExpress Global Deals &rarr;</a></div>` : ""}
            </div>
          `}
        </div>
      </section>
      ${newsletterSection(1)}
    `
  });

  // 4. Kits Index & Kit Pages
  siteUrls.push("/kits/");
  emitPage("kits/index.html", {
    title: "Complete Desk Setup & AI Stack Blueprints",
    description: "Four ready-to-copy hybrid kits combining Amazon ergonomic gear with modern AI software.",
    depth: 1,
    activeNav: "kits",
    canonicalPath: "/kits/",
    bodyHtml: `
      <section class="section">
        <div class="container">
          <div class="breadcrumbs"><a href="../">Home</a> / Complete Kits</div>
          <h1>Complete Desk &amp; AI Blueprints</h1>
          <p class="lead">Don't guess compatibility piece by piece. Pick the workstation blueprint that matches your work and budget.</p>
          <div class="grid-2">
            ${kits.map((k) => `
              <article class="card">
                ${k.image ? `<a href="./${escapeHtml(k.slug)}/" class="kit-photo"><img src="../assets/images/${escapeHtml(k.image)}" alt="${escapeHtml(k.title)}" loading="lazy"><span class="photo-badge">${escapeHtml(k.heroTag)}</span></a>` : ""}
                <div class="badge-row">
                  <span class="badge badge-teal">${escapeHtml(k.heroTag)}</span>
                  <span class="badge">${escapeHtml(k.budgetLabel)}</span>
                </div>
                <h2><a href="./${escapeHtml(k.slug)}/" style="color:var(--ink);">${escapeHtml(k.title)}</a></h2>
                <p style="color:var(--muted);margin:0;">${escapeHtml(k.whyItWorks)}</p>
                <div class="meta-line">
                  <span>Target: <strong>${escapeHtml(k.audience)}</strong></span>
                </div>
                <div class="card-actions">
                  <a class="btn btn-primary" href="./${escapeHtml(k.slug)}/">View Blueprint &amp; Links &rarr;</a>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      </section>
      ${newsletterSection(1)}
    `
  });

  for (const k of kits) {
    siteUrls.push(`/kits/${k.slug}/`);
    const kitProds = k.productIds.map((id) => productById[id]).filter(Boolean);
    const kitSoft = k.softwareIds.map((id) => softwareById[id]).filter(Boolean);
    emitPage(`kits/${k.slug}/index.html`, {
      title: k.title,
      description: k.subtitle,
      depth: 2,
      activeNav: "kits",
      canonicalPath: `/kits/${k.slug}/`,
      ogImage: k.image ? `${cleanBase}/assets/images/${k.image}` : "",
      bodyHtml: `
        <section class="section">
          <div class="container">
            <div class="breadcrumbs"><a href="../../">Home</a> / <a href="../">Kits</a> / ${escapeHtml(k.title)}</div>
            <div class="badge-row" style="margin-bottom:10px;">
              <span class="badge badge-teal">${escapeHtml(k.heroTag)}</span>
              <span class="badge">${escapeHtml(k.budgetLabel)}</span>
              <span class="badge">${escapeHtml(k.audience)}</span>
            </div>
            <h1>${escapeHtml(k.title)}</h1>
            <p class="lead">${escapeHtml(k.whyItWorks)}</p>
            ${k.image ? `<div class="kit-photo" style="max-width:860px;margin:20px 0 28px;"><img src="../../assets/images/${escapeHtml(k.image)}" alt="${escapeHtml(k.title)}" fetchpriority="high"></div>` : ""}

            <h2 style="margin-top:28px;">Part 1: Physical Hardware (Amazon)</h2>
            <div class="grid-2" style="margin-bottom:32px;">
              ${kitProds.map((p) => productCard(p, 2, config)).join("")}
            </div>

            <h2>Part 2: AI &amp; SaaS Workflow Layer</h2>
            <div class="grid-3" style="margin-bottom:32px;">
              ${kitSoft.map((s) => softwareCard(s, 2, config)).join("")}
            </div>

            <div class="card">
              <h2>4-Step Implementation Sequence</h2>
              <ol class="clean-list" style="font-size:1rem;">
                ${k.setupSteps.map((step) => `<li style="margin-bottom:10px;">${escapeHtml(step)}</li>`).join("")}
              </ol>
            </div>
          </div>
        </section>
      `
    });
  }

  // 5. Guides Index & Guide Pages
  siteUrls.push("/guides/");
  emitPage("guides/index.html", {
    title: "Desk Setup & AI Stack Buying Guides",
    description: "Practical hardware comparisons, ergonomics blueprints, and AI software guides for remote professionals.",
    depth: 1,
    activeNav: "guides",
    canonicalPath: "/guides/",
    bodyHtml: `
      <section class="section">
        <div class="container">
          <div class="breadcrumbs"><a href="../">Home</a> / Guides</div>
          <h1>Buying Guides &amp; Setup Blueprints</h1>
          <p class="lead">Straight-to-the-point comparisons and checklists updated for 2026 workflows.</p>
          <div class="grid-2">
            ${guides.map((g) => `
              <article class="card">
                <div class="badge-row">
                  <span class="badge badge-teal">${escapeHtml(g.category)}</span>
                  <span class="badge">${escapeHtml(g.readTime)}</span>
                </div>
                <h2><a href="./${escapeHtml(g.slug)}/" style="color:var(--ink);">${escapeHtml(g.title)}</a></h2>
                <p style="color:var(--muted);margin:0;">${escapeHtml(g.description)}</p>
                <div class="card-actions">
                  <a class="btn btn-primary btn-sm" href="./${escapeHtml(g.slug)}/">Read Full Guide &rarr;</a>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      </section>
      ${newsletterSection(1)}
    `
  });

  for (const g of guides) {
    siteUrls.push(`/guides/${g.slug}/`);
    const faqLd = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: g.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a }
      }))
    };
    const articleLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: g.title,
      description: g.description,
      dateModified: g.updatedAt,
      author: { "@type": "Organization", name: config.brand }
    };

    emitPage(`guides/${g.slug}/index.html`, {
      title: g.title,
      description: g.description,
      depth: 2,
      activeNav: "guides",
      canonicalPath: `/guides/${g.slug}/`,
      jsonLd: [articleLd, faqLd],
      bodyHtml: `
        <section class="section">
          <div class="container article-body">
            <div class="breadcrumbs"><a href="../../">Home</a> / <a href="../">Guides</a> / ${escapeHtml(g.category)}</div>
            <div class="badge-row" style="margin-bottom:10px;">
              <span class="badge badge-teal">${escapeHtml(g.category)}</span>
              <span class="badge">${escapeHtml(g.readTime)}</span>
              <span class="badge">Updated ${escapeHtml(g.updatedAt)}</span>
            </div>
            <h1>${escapeHtml(g.title)}</h1>
            <p class="lead">${escapeHtml(g.description)}</p>

            <div class="card" style="margin:24px 0;background:#F0FDFA;border-color:#99F6E4;">
              <h3 style="margin-bottom:4px;">Quick Verdict Picks</h3>
              <div style="display:grid;gap:10px;margin-top:8px;">
                ${g.quickPicks.map((qp) => {
                  const isProd = qp.itemType === "product";
                  const obj = isProd ? productById[qp.itemId] : softwareById[qp.itemId];
                  if (!obj) return "";
                  const url = isProd ? amazonUrl(obj, config) : saasUrl(obj, config);
                  const detailHref = isProd ? `../../gear/${obj.slug}/` : `../../software/${obj.slug}/`;
                  return `
                    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:10px 12px;background:#fff;border-radius:10px;border:1px solid var(--border);">
                      <div>
                        <span class="badge ${isProd ? "badge-amber" : "badge-indigo"}">${escapeHtml(qp.label)}</span>
                        <div style="margin-top:4px;"><strong><a href="${detailHref}" style="color:var(--ink);">${escapeHtml(obj.name)}</a></strong>${isProd && obj.approxRange ? ` <span class="badge">${escapeHtml(obj.approxRange)}</span>` : ""} — <span style="font-size:0.88rem;color:var(--muted);">${escapeHtml(qp.reason)}</span></div>
                      </div>
                      <a class="btn ${isProd ? "btn-amazon" : "btn-saas"} btn-sm" href="${escapeHtml(url)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="${isProd ? "amazon" : "saas"}" data-track-id="${escapeHtml(obj.id)}">${isProd ? "View on Amazon" : "Visit Tool"}</a>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>

            ${g.sections.map((sec) => `
              <h2>${escapeHtml(sec.heading)}</h2>
              ${sec.paragraphs.map((para) => `<p>${escapeHtml(para)}</p>`).join("")}
            `).join("")}

            <h2>Side-by-Side Comparison</h2>
            <div class="table-wrap" style="margin-bottom:32px;">
              <table>
                <thead>
                  <tr><th>Pick</th><th>Best For</th><th>Tier</th><th>Standout Feature</th></tr>
                </thead>
                <tbody>
                  ${g.comparisonRows.map((r) => `
                    <tr>
                      <td><strong>${escapeHtml(r.item)}</strong></td>
                      <td>${escapeHtml(r.bestFor)}</td>
                      <td>${escapeHtml(r.tier)}</td>
                      <td>${escapeHtml(r.standout)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>

            <h2>Frequently Asked Questions</h2>
            ${g.faqs.map((f) => `
              <div class="faq-item">
                <h3>${escapeHtml(f.q)}</h3>
                <p style="margin:0;color:var(--muted);">${escapeHtml(f.a)}</p>
              </div>
            `).join("")}
          </div>
        </section>
        ${newsletterSection(2)}
      `
    });
  }

  // 6. Setup Finder Quiz Page
  siteUrls.push("/finder/");
  emitPage("finder/index.html", {
    title: "30-Second Desk & AI Stack Finder",
    description: "Answer 4 quick questions to get a custom desk hardware and AI software blueprint matched to your budget.",
    depth: 1,
    activeNav: "finder",
    canonicalPath: "/finder/",
    bodyHtml: `
      <section class="section">
        <div class="container">
          <div class="breadcrumbs"><a href="../">Home</a> / Setup Finder</div>
          <h1>30-Second Desk &amp; AI Stack Finder</h1>
          <p class="lead">Select your role, budget tier, main desk frustration, and software goal—DeskPilot builds your personalized gear + AI blueprint instantly.</p>

          <div class="quiz-card" id="dp-quiz-root">
            <h3>1. What best describes your daily work?</h3>
            <div class="quiz-options">
              <button type="button" class="quiz-opt selected" data-q="role" data-val="remote"><strong>Remote Employee / Manager</strong><span>Calls, docs, dual screens, focus</span></button>
              <button type="button" class="quiz-opt" data-q="role" data-val="creator"><strong>YouTuber / Shorts Creator</strong><span>Voiceovers, lighting, rapid video edits</span></button>
              <button type="button" class="quiz-opt" data-q="role" data-val="builder"><strong>Developer / Solo Founder</strong><span>Deep work, automation, custom tools</span></button>
              <button type="button" class="quiz-opt" data-q="role" data-val="nomad"><strong>Digital Nomad / Traveler</strong><span>Lightweight carry-on ergonomics</span></button>
            </div>

            <h3>2. What hardware budget tier fits right now?</h3>
            <div class="quiz-options">
              <button type="button" class="quiz-opt selected" data-q="budget" data-val="budget"><strong>Starter Budget ($)</strong><span>Highest impact per dollar first</span></button>
              <button type="button" class="quiz-opt" data-q="budget" data-val="mid"><strong>Mid-Range Sweet Spot ($$)</strong><span>Balanced durability and comfort</span></button>
              <button type="button" class="quiz-opt" data-q="budget" data-val="pro"><strong>Pro Studio / Flagship ($$$)</strong><span>Long-term broadcast &amp; ergonomic gear</span></button>
            </div>

            <h3>3. Which desk annoyance bothers you most?</h3>
            <div class="quiz-options">
              <button type="button" class="quiz-opt selected" data-q="pain" data-val="eye"><strong>Eye Strain &amp; Screen Glare</strong><span>Tired eyes during evening work</span></button>
              <button type="button" class="quiz-opt" data-q="pain" data-val="neck"><strong>Neck &amp; Posture Fatigue</strong><span>Screen sitting too low or cramped desk</span></button>
              <button type="button" class="quiz-opt" data-q="pain" data-val="audio"><strong>Echoey Room Audio</strong><span>Calls and recordings sound hollow</span></button>
              <button type="button" class="quiz-opt" data-q="pain" data-val="cables"><strong>Messy Cords &amp; Dongles</strong><span>Too many adapters on the desk</span></button>
            </div>

            <h3>4. Which AI / digital outcome matters most?</h3>
            <div class="quiz-options">
              <button type="button" class="quiz-opt selected" data-q="goal" data-val="focus"><strong>Focus &amp; Remote Security</strong><span>Clean workspace OS + safe travel Wi-Fi</span></button>
              <button type="button" class="quiz-opt" data-q="goal" data-val="youtube"><strong>Ship Videos &amp; Shorts Faster</strong><span>AI narration + rapid caption editing</span></button>
              <button type="button" class="quiz-opt" data-q="goal" data-val="seo"><strong>Content &amp; Newsletter Growth</strong><span>SEO guides + owned email audience</span></button>
              <button type="button" class="quiz-opt" data-q="goal" data-val="automate"><strong>Workflow &amp; Support Automation</strong><span>No-code webhooks + 24/7 AI answers</span></button>
            </div>

            <button type="button" class="btn btn-primary" id="dp-quiz-submit">Generate My Blueprint &rarr;</button>
          </div>

          <div id="dp-quiz-result"></div>
        </div>
      </section>
    `
  });

  // 7. Social Link-in-Bio Hub (/links/)
  siteUrls.push("/links/");
  emitPage("links/index.html", {
    title: "Quick Links Hub (YouTube Shorts & Pinterest)",
    description: "Direct access to DeskPilot's top-recommended desk hardware, AI creator tools, and 30-second setup finder.",
    depth: 1,
    activeNav: "links",
    canonicalPath: "/links/",
    bodyHtml: `
      <section class="section">
        <div class="container links-hub">
          <div style="text-align:center;margin-bottom:24px;">
            <div class="brand-mark" style="margin:0 auto 10px;width:48px;height:48px;font-size:1.15rem;">DP</div>
            <h1 style="margin-bottom:6px;">${escapeHtml(config.brand)} Resource Hub</h1>
            <p style="color:var(--muted);margin:0;">Direct links from our YouTube Shorts, Reels &amp; Pinterest blueprints.</p>
          </div>

          <h3 style="margin:10px 0 10px;">As Seen in Latest YouTube Shorts</h3>
          ${aliexpressDeals.length ? `
          <a class="hub-link" href="../deals/" style="border-color:var(--rose-ink);background:linear-gradient(135deg,#FFF1F2,#FAF5FF);">
            <span>Browse All ${aliexpressDeals.length} Live AliExpress Deals (Daily Prices)</span>
            <span class="badge" style="background:var(--rose-soft);color:var(--rose-ink);">Live Deals</span>
          </a>` : ""}
          ${[...products].slice(-4).reverse().map((p) => `
            <a class="hub-link" href="../gear/${escapeHtml(p.slug)}/">
              <span>${escapeHtml(p.name)}</span>
              <span class="badge badge-teal">Latest Pick</span>
            </a>
          `).join("")}

          <h3 style="margin:22px 0 10px;">Top Selling Live AliExpress Deals</h3>
          ${aliexpressDeals.length ? [...aliexpressDeals].sort((a, b) => b.orders - a.orders).slice(0, 4).map((d) => {
            const shortTitle = d.title.length > 56 ? `${d.title.slice(0, 53).trim()}...` : d.title;
            return `
            <a class="hub-link" href="${escapeHtml(d.promotionLink)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="ae-${escapeHtml(d.id)}">
              <span>${escapeHtml(shortTitle)}</span>
              <span class="badge" style="background:var(--rose-soft);color:var(--rose-ink);">${escapeHtml(d.salePrice)}</span>
            </a>`;
          }).join("") : ""}

          <h3 style="margin:22px 0 10px;">Setup Blueprints &amp; Finder</h3>
          <a class="hub-link" href="../finder/">
            <span>30-Second Desk &amp; AI Setup Finder</span>
            <span class="badge badge-teal">Start Here</span>
          </a>
          <a class="hub-link" href="../kits/minimalist-remote-desk/">
            <span>The Minimalist Remote Desk Kit</span>
            <span class="badge">Blueprint</span>
          </a>
          <a class="hub-link" href="../kits/creator-audio-video-studio/">
            <span>Faceless YouTube &amp; Shorts Studio Kit</span>
            <span class="badge">Creator</span>
          </a>

          <h3 style="margin:22px 0 10px;">Top Hardware Picks (Amazon)</h3>
          ${products.slice(0, 4).map((p) => `
            <a class="hub-link" href="${escapeHtml(amazonUrl(p, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="amazon" data-track-id="${escapeHtml(p.id)}">
              <span>${escapeHtml(p.name)}</span>
              <span class="badge badge-amber">${escapeHtml(p.tierLabel)}</span>
            </a>
          `).join("")}
          ${config.aliexpressUrl ? `
          <a class="hub-link" href="${escapeHtml(config.aliexpressUrl)}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="global-deals">
            <span>Shop Global Tech &amp; Desk Deals on AliExpress</span>
            <span class="badge" style="background:var(--rose-soft);color:var(--rose-ink);">AliExpress</span>
          </a>` : ""}

          <h3 style="margin:22px 0 10px;">Featured AI &amp; SaaS Stack</h3>
          ${software.slice(0, 4).map((s) => `
            <a class="hub-link" href="${escapeHtml(saasUrl(s, config))}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="saas" data-track-id="${escapeHtml(s.id)}">
              <span>${escapeHtml(s.name)} — ${escapeHtml(s.categoryLabel)}</span>
              <span class="badge badge-indigo">Try Tool</span>
            </a>
          `).join("")}

          ${config.social?.youtube ? `
          <h3 style="margin:22px 0 10px;">Official Channels</h3>
          <a class="hub-link" href="${escapeHtml(config.social.youtube)}" target="_blank" rel="noopener">
            <span>Follow DeskPilot on YouTube (@deskpilot-hq)</span>
            <span class="badge badge-teal">YouTube</span>
          </a>` : ""}
          ${config.social?.pinterest ? `
          <a class="hub-link" href="${escapeHtml(config.social.pinterest)}" target="_blank" rel="noopener">
            <span>Follow DeskPilot on Pinterest (@alsoeverything001)</span>
            <span class="badge badge-amber">Pinterest</span>
          </a>` : ""}
        </div>
      </section>
    `
  });

  // 8. Trust, Policy, Contact & 404 Pages
  siteUrls.push("/about/");
  emitPage("about/index.html", {
    title: "About DeskPilot & How We Pick Gear",
    description: "Our editorial standards for evaluating ergonomic desk hardware and recurring AI productivity tools.",
    depth: 1,
    activeNav: "about",
    canonicalPath: "/about/",
    bodyHtml: `
      <section class="section">
        <div class="container article-body">
          <div class="breadcrumbs"><a href="../">Home</a> / About</div>
          <h1>About ${escapeHtml(config.brand)}</h1>
          <p class="lead">${escapeHtml(config.brand)} exists to solve one practical problem: most workspace guides ignore software workflows, and most AI tool lists ignore physical ergonomics.</p>
          <h2>How We Evaluate Hardware &amp; Software</h2>
          <ul class="clean-list">
            <li><strong>Problem-First Selection:</strong> Every product or SaaS tool must solve a clear bottleneck (glare, posture, audio noise, editing time, or repetitive admin).</li>
            <li><strong>Budget Tier Transparency:</strong> We pair budget picks ($) alongside pro flagships ($$$) so beginners never overspend on day one.</li>
            <li><strong>Editorial Independence:</strong> Commissions never dictate rankings, and every review calls out real trade-offs alongside strengths.</li>
          </ul>
          <p><a class="btn btn-primary" href="../finder/">Try the Setup Finder</a></p>
        </div>
      </section>
    `
  });

  siteUrls.push("/contact/");
  emitPage("contact/index.html", {
    title: "Custom Desk Setup Request & Contact",
    description: "Ask a question about desk compatibility, monitor arms, or AI creator stacks.",
    depth: 1,
    activeNav: "contact",
    canonicalPath: "/contact/",
    bodyHtml: `
      <section class="section">
        <div class="container article-body">
          <div class="breadcrumbs"><a href="../">Home</a> / Contact</div>
          <h1>Custom Setup Request &amp; Support</h1>
          <p class="lead">Need instant guidance? Click <strong>Ask DeskPilot AI</strong> in the bottom-right corner for 24/7 matching—or send a detailed workspace request below.</p>
          <div class="card">
            <form id="dp-contact-form" style="display:grid;gap:14px;">
              <div>
                <label for="c-name" style="display:block;font-weight:700;margin-bottom:4px;">Your Name</label>
                <input class="input" id="c-name" name="name" type="text" required style="width:100%;" placeholder="Alex Rivera">
              </div>
              <div>
                <label for="c-email" style="display:block;font-weight:700;margin-bottom:4px;">Email Address</label>
                <input class="input" id="c-email" name="email" type="email" required style="width:100%;" placeholder="you@domain.com">
              </div>
              <div>
                <label for="c-goal" style="display:block;font-weight:700;margin-bottom:4px;">What are you building or upgrading?</label>
                <textarea class="input" id="c-goal" name="message" rows="4" required style="width:100%;" placeholder="Example: Dual-monitor remote desk + quiet mic for YouTube tutorials under a starter budget..."></textarea>
              </div>
              <button class="btn btn-primary" type="submit">Submit Request</button>
            </form>
            <div id="dp-contact-status"></div>
          </div>
        </div>
      </section>
    `
  });

  siteUrls.push("/disclosure/");
  emitPage("disclosure/index.html", {
    title: "Affiliate & Amazon Associates Disclosure",
    description: "Transparency regarding DeskPilot's Amazon Associates participation and SaaS partner links.",
    depth: 1,
    activeNav: "disclosure",
    canonicalPath: "/disclosure/",
    bodyHtml: `
      <section class="section">
        <div class="container article-body">
          <div class="breadcrumbs"><a href="../">Home</a> / Affiliate Disclosure</div>
          <h1>Affiliate Disclosure</h1>
          <div class="amazon-required" style="margin:18px 0;">
            As an Amazon Associate, ${escapeHtml(config.brand)} earns from qualifying purchases.
          </div>
          <p>${escapeHtml(config.brand)} is a reader-supported publication. When you click on links to Amazon, AliExpress, or software partners (including AI, productivity, newsletter, and security platforms) and make a qualifying purchase or subscription, we may receive an affiliate commission at zero additional cost to you.</p>
          <h2>Pricing &amp; Availability Notice</h2>
          <p>Because merchant pricing and promotions change frequently, ${escapeHtml(config.brand)} uses general budget tiers ($, $$, $$$) rather than static price quotes. Always verify live pricing, shipping, and subscription terms directly on the merchant's checkout page before purchasing.</p>
        </div>
      </section>
    `
  });

  siteUrls.push("/privacy/");
  emitPage("privacy/index.html", {
    title: "Privacy Policy",
    description: "How DeskPilot handles contact inquiries, newsletter signups, and outbound affiliate referrals.",
    depth: 1,
    activeNav: "privacy",
    canonicalPath: "/privacy/",
    bodyHtml: `
      <section class="section">
        <div class="container article-body">
          <div class="breadcrumbs"><a href="../">Home</a> / Privacy Policy</div>
          <h1>Privacy Policy</h1>
          <p class="lead">We collect the minimum information necessary to operate ${escapeHtml(config.brand)} cleanly and respectfully.</p>
          <h2>Information You Provide</h2>
          <p>If you subscribe to our checklist or submit a setup inquiry, your email and message are used solely to deliver the requested checklist or respond to your inquiry. We never sell or rent subscriber addresses.</p>
          <h2>Local Browser Preferences &amp; Outbound Links</h2>
          <p>Our Setup Finder and Smart Advisor run directly inside your browser without storing personal profiles on external servers. When you click outbound links to Amazon or third-party SaaS providers, those merchants apply their own privacy and cookie policies.</p>
        </div>
      </section>
    `
  });

  emitPage("404.html", {
    title: "Page Not Found",
    description: "The page you requested could not be found on DeskPilot.",
    depth: 0,
    activeNav: "",
    canonicalPath: "/404.html",
    bodyHtml: `
      <section class="section" style="text-align:center;padding:72px 20px;">
        <div class="container">
          <span class="badge badge-teal">404</span>
          <h1 style="margin-top:12px;">We couldn't find that setup page</h1>
          <p class="lead" style="margin:0 auto 24px;">Jump back to the homepage or launch the 30-second Setup Finder.</p>
          <div class="btn-row" style="justify-content:center;">
            <a class="btn btn-primary" href="./">Back to Home</a>
            <a class="btn btn-outline" href="./finder/">Launch Setup Finder</a>
          </div>
        </div>
      </section>
    `
  });

  // 9. Sitemap & Robots.txt
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${siteUrls.map((u) => `  <url><loc>${escapeHtml(`${cleanBase}${u}`)}</loc></url>`).join("\n")}
</urlset>
`;
  writeOut("sitemap.xml", sitemapXml);

  const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${cleanBase}/sitemap.xml
`;
  writeOut("robots.txt", robotsTxt);

  if (config.customDomain) {
    writeOut("CNAME", `${config.customDomain.trim()}\n`);
  }

  if (config.googleVerificationFile) {
    writeOut(config.googleVerificationFile, `google-site-verification: ${config.googleVerificationFile}\n`);
  }

  // 10. Pinterest Auto-Publish RSS 2.0 Feed
  const guideImgs = ["pin-05.jpg", "pin-06.jpg", "pin-07.jpg", "pin-08.jpg", "pin-09.jpg", "pin-11.jpg", "pin-12.jpg", "pin-13.jpg", "pin-14.jpg", "pin-10.jpg", "pin-15.jpg", "pin-23.jpg"];
  const pinItems = [
    ...kits.map((k, idx) => ({
      img: `pin-0${idx + 1}.jpg`,
      title: k.pinterestHook,
      link: `${cleanBase}/kits/${k.slug}/`,
      desc: `${k.subtitle}. See the full ${k.productIds.length}-piece gear checklist + AI stack in our free DeskPilot blueprint.`
    })),
    ...guides.map((g, idx) => ({
      img: guideImgs[idx] || "pin-05.jpg",
      title: g.title,
      link: `${cleanBase}/guides/${g.slug}/`,
      desc: g.description
    })),
    {
      img: "pin-10.jpg",
      title: "30-Second Desk & AI Setup Finder (Free Custom Blueprint)",
      link: `${cleanBase}/finder/`,
      desc: "Answer 4 quick questions to get a custom desk hardware and AI software blueprint matched to your budget."
    },
    {
      img: "pin-15.jpg",
      title: "UGREEN Nexode 100W GaN Charger: Replace 4 Heavy Bricks",
      link: `${cleanBase}/gear/ugreen-nexode-100w-gan/`,
      desc: "Compact 4-port 100W GaN II USB-C wall charger built for laptops, tablets, and travel bags."
    },
    {
      img: "pin-16.jpg",
      title: "Carhartt Rain Defender Heavyweight Hoodie: Sheds Light Rain",
      link: `${cleanBase}/gear/carhartt-rain-defender-hoodie/`,
      desc: "13-ounce heavyweight workwear fleece with water-repellent DWR finish, triple-stitched seams, and hidden security pocket."
    },
    {
      img: "pin-17.jpg",
      title: "Fanttik E1 Max Electric Screwdriver: 50 Magnetic Bits in One Pop-Up Case",
      link: `${cleanBase}/gear/fanttik-e1-max-screwdriver/`,
      desc: "200 RPM precision cordless driver with dual torque settings, 4 LEDs, USB-C charging, and 50 S2 steel bits for PCs and everyday tech."
    },
    {
      img: "pin-18.jpg",
      title: "60+ Live Tech, Desk & EDC Deals on AliExpress (Updated Daily)",
      link: `${cleanBase}/deals/`,
      desc: "Trending desk gear, 100W GaN chargers, precision tools, fitness equipment, and outdoor apparel with daily verified prices."
    },
    {
      img: "pin-19.jpg",
      title: "UREVO Strol 2E 2-in-1 Under Desk Folding Treadmill (Sports & WFH)",
      link: `${cleanBase}/gear/urevo-strol-2e-walking-pad/`,
      desc: "2.25 HP quiet folding walking pad (0.6-6.2 MPH, 265 lb capacity) for daily steps under a standing desk and compact home cardio."
    },
    {
      img: "pin-20.jpg",
      title: "Elgato Stream Deck MK.2: 15 LCD Macro Keys for Fast Desk Workflows",
      link: `${cleanBase}/gear/elgato-stream-deck-mk2/`,
      desc: "Launch video edits, audio scenes, calls, and AI shortcuts in one tap with 15 customizable LCD keys and detachable USB-C."
    },
    {
      img: "pin-21.jpg",
      title: "Anker MagGo 3-in-1 Foldable Qi2 Travel Charger (15W Fast Charging)",
      link: `${cleanBase}/gear/anker-maggo-qi2-station/`,
      desc: "Palm-sized foldable Qi2 15W phone, MFW Apple Watch, and earbud charging stand with a 40W USB-C wall charger included."
    },
    {
      img: "pin-22.jpg",
      title: "Columbia Steens Mountain 2.0 Full Zip Fleece Jacket (250g Warmth)",
      link: `${cleanBase}/gear/columbia-steens-mountain-fleece/`,
      desc: "Ultra-soft 250 gsm MTR filament fleece with zippered hand pockets and drawcord hem for cold desks, travel, and winter layering."
    },
    {
      img: "pin-23.jpg",
      title: "Leatherman Wave Plus 18-in-1 Stainless Steel Multitool (EDC)",
      link: `${cleanBase}/gear/leatherman-wave-plus/`,
      desc: "18 locking 420HC steel tools with replaceable wire cutters, scissors, saw, and bit drivers backed by a 25-year warranty."
    },
    {
      img: "pin-24.jpg",
      title: "Owala FreeSip 32 oz Insulated Stainless Steel Bottle (24h Cold)",
      link: `${cleanBase}/gear/owala-freesip-32oz/`,
      desc: "Triple-layer BPA-free insulated bottle with patented upright straw + swig spout and leak-proof locking carry loop."
    },
    {
      img: "pin-25.jpg",
      title: "OCOOPA UT2s Magnetic Rechargeable Hand Warmers (Winter 2-Pack)",
      link: `${cleanBase}/gear/ocoopa-hand-warmers-ut2/`,
      desc: "2-in-1 magnetic split pocket hand warmers with 3 heat levels up to 131°F, USB-C charging, and emergency phone power bank."
    },
    {
      img: "pin-26.jpg",
      title: "Dreo Atom One 1500W Portable Ceramic Space Heater for Cold Desks",
      link: `${cleanBase}/gear/dreo-atom-one-space-heater/`,
      desc: "Fast 2-second PTC ceramic warmth with 70-degree oscillation, quiet airflow, ECO thermostat, and tip-over safety shutoff."
    },
    {
      img: "pin-27.jpg",
      title: "Ember Mug 2 Smart Mug (14 oz): Exact Coffee Heat All Day",
      link: `${cleanBase}/gear/ember-mug-2-smart-mug/`,
      desc: "Holds coffee or tea between 120°F and 145°F for up to 80 minutes standalone or all day on its included charging coaster."
    },
    {
      img: "pin-28.jpg",
      title: "LEVOIT Dual 150 3L Top-Fill Cool Mist Humidifier for Winter Desks",
      link: `${cleanBase}/gear/levoit-dual-150-humidifier/`,
      desc: "Compact 3-liter top-fill ultrasonic cool mist humidifier with 25-hour runtime, whisper-quiet 28 dB output, and easy dial control."
    },
    {
      img: "pin-29.jpg",
      title: "COSORI Coffee Mug Warmer (24W): Hot Coffee All Morning Under $35",
      link: `${cleanBase}/gear/cosori-coffee-mug-warmer/`,
      desc: "Brushed stainless steel 24W mug warmer with 77°F-194°F touch LED controls and 10-minute gravity-induction auto shutoff."
    },
    {
      img: "pin-30.jpg",
      title: "RENPHO Eyeris 1 Heated Eye Massager: 15-Minute Winter Screen Recovery",
      link: `${cleanBase}/gear/renpho-eyeris-1-eye-massager/`,
      desc: "Foldable heated 104°F-107°F eye compression massager with 5 massage modes and Bluetooth audio for tired remote-work eyes."
    }
  ];

  const baseDateMs = Date.UTC(2026, 11, 1, 12, 0, 0);
  const rssItemsXml = pinItems
    .map((item, idx) => {
      const imgFile = path.join(DIST, "assets/pins", item.img);
      const byteLen = fs.existsSync(imgFile) ? fs.statSync(imgFile).size : 0;
      const imgUrl = `${cleanBase}/assets/pins/${item.img}`;
      const pubDate = new Date(baseDateMs + idx * 86400000).toUTCString();
      return `    <item>
      <title>${escapeHtml(item.title)}</title>
      <link>${escapeHtml(item.link)}</link>
      <guid isPermaLink="true">${escapeHtml(item.link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeHtml(item.desc)}</description>
      <enclosure url="${escapeHtml(imgUrl)}" length="${byteLen}" type="image/jpeg" />
      <media:content url="${escapeHtml(imgUrl)}" medium="image" width="1000" height="1500" />
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeHtml(config.brand)} — Desk Setups &amp; AI Creator Blueprints</title>
    <link>${escapeHtml(cleanBase)}/</link>
    <atom:link href="${escapeHtml(cleanBase)}/pinterest-feed.xml" rel="self" type="application/rss+xml" />
    <description>${escapeHtml(config.description)}</description>
    <language>en-us</language>
${rssItemsXml}
  </channel>
</rss>
`;
  writeOut("pinterest-feed.xml", rssXml);

  const elapsed = Date.now() - started;
  console.log(`DeskPilot build complete: ${pageCount} HTML pages + sitemap.xml + robots.txt generated in ${elapsed}ms -> dist/`);
  return { pageCount, elapsed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildSite();
}
