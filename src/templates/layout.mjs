export function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function prefixForDepth(depth = 0) {
  return depth === 0 ? "./" : "../".repeat(depth);
}

export function amazonUrl(product, config) {
  const domain = config.amazonDomain || "www.amazon.com";
  const tag = encodeURIComponent(config.amazonTag || "deskpilot-20");
  const q = encodeURIComponent(product.searchQuery || product.name);
  return `https://${domain}/s?k=${q}&tag=${tag}`;
}

export function saasUrl(tool, config) {
  const entry = config.saasLinks?.[tool.id];
  if (entry && entry.url) return entry.url;
  return `https://www.google.com/search?q=${encodeURIComponent(tool.name)}`;
}

export function renderLayout({
  title,
  description,
  depth = 0,
  activeNav = "",
  canonicalPath = "/",
  ogImage = "",
  jsonLd = [],
  config,
  catalogPayload,
  bodyHtml
}) {
  const root = prefixForDepth(depth);
  const fullTitle = title.includes(config.brand) ? title : `${title} | ${config.brand}`;
  const cleanBase = (config.baseUrl || "https://YOUR-GITHUB-USERNAME.github.io/deskpilot").replace(/\/$/, "");
  const canonicalUrl = `${cleanBase}${canonicalPath}`;
  const resolvedOgImage = ogImage || `${cleanBase}/assets/images/hero-desk.webp`;

  const ldScripts = (Array.isArray(jsonLd) ? jsonLd : [jsonLd])
    .filter(Boolean)
    .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
    .join("\n  ");

  const analyticsScript = config.analyticsDomain
    ? `<script defer data-domain="${escapeHtml(config.analyticsDomain)}" src="https://plausible.io/js/script.js"></script>`
    : "";

  const gaScript = config.gaMeasurementId
    ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.gaMeasurementId)}"></script>
  <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${escapeHtml(config.gaMeasurementId)}');</script>`
    : "";

  const pinterestVerifyMeta = config.pinterestVerifyCode
    ? `<meta name="p:domain_verify" content="${escapeHtml(config.pinterestVerifyCode)}">`
    : "";

  const impactVerifyMeta = config.impactVerifyCode
    ? `<meta name='impact-site-verification' value='${escapeHtml(config.impactVerifyCode)}'>`
    : "";

  const navItems = [
    { key: "gear", label: "Desk Gear", href: `${root}gear/index.html` },
    { key: "deals", label: "AliExpress Deals", href: `${root}deals/index.html` },
    { key: "software", label: "AI Stack", href: `${root}software/index.html` },
    { key: "kits", label: "Kits", href: `${root}kits/index.html` },
    { key: "guides", label: "Guides", href: `${root}guides/index.html` },
    { key: "links", label: "Links", href: `${root}links/index.html` },
    { key: "contact", label: "Contact", href: `${root}contact/index.html` },
    { key: "finder", label: "Setup Finder", href: `${root}finder/index.html`, cta: true }
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(fullTitle)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="icon" type="image/svg+xml" href="${root}favicon.svg">
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(fullTitle)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonicalUrl)}">
  <meta property="og:image" content="${escapeHtml(resolvedOgImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(fullTitle)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(resolvedOgImage)}">
  <link rel="stylesheet" href="${root}assets/main.css">
  ${pinterestVerifyMeta}
  ${impactVerifyMeta}
  ${ldScripts}
  ${analyticsScript}
  ${gaScript}
</head>
<body data-root="${root}">
  <div class="ftc-bar">
    Reader-supported: When you buy through links on ${escapeHtml(config.brand)}, we may earn an affiliate commission at no extra cost to you.
    <a href="${root}disclosure/index.html">Full Disclosure</a>
  </div>

  <header class="site-header">
    <div class="container nav-inner">
      <a class="brand" href="${root}index.html">
        <span class="brand-mark">DP</span>
        <span>${escapeHtml(config.brand)}</span>
      </a>
      <button class="menu-btn" type="button" id="dp-menu-toggle" aria-expanded="false" aria-controls="dp-nav">Menu</button>
      <nav class="nav-links" id="dp-nav" aria-label="Main navigation">
        ${navItems
          .map(
            (n) =>
              `<a href="${n.href}" class="${n.cta ? "nav-cta" : ""}${activeNav === n.key ? " active" : ""}">${escapeHtml(n.label)}</a>`
          )
          .join("\n        ")}
      </nav>
    </div>
  </header>

  <main>
    ${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <strong style="color: var(--ink); font-size: 1.05rem;">${escapeHtml(config.brand)}</strong>
          <p style="margin: 8px 0 14px;">${escapeHtml(config.tagline)}. Built to help remote builders pair ergonomic hardware with high-leverage AI tools.</p>
          <div class="amazon-required">
            As an Amazon Associate, ${escapeHtml(config.brand)} earns from qualifying purchases.
          </div>
        </div>
        <div>
          <strong style="color: var(--ink);">Explore</strong>
          <ul class="footer-links">
            <li><a href="${root}gear/index.html">Curated Desk Gear</a></li>
            <li><a href="${root}deals/index.html">AliExpress Hot Deals</a></li>
            <li><a href="${root}software/index.html">AI &amp; SaaS Stack</a></li>
            <li><a href="${root}kits/index.html">Complete Setup Kits</a></li>
            <li><a href="${root}guides/index.html">Buying Guides</a></li>
            <li><a href="${root}finder/index.html">30-Second Setup Finder</a></li>
          </ul>
        </div>
        <div>
          <strong style="color: var(--ink);">Trust &amp; Policies</strong>
          <ul class="footer-links">
            <li><a href="${root}about/index.html">About &amp; Testing Method</a></li>
            <li><a href="${root}disclosure/index.html">Affiliate Disclosure</a></li>
            <li><a href="${root}privacy/index.html">Privacy Policy</a></li>
            <li><a href="${root}contact/index.html">Custom Setup Request</a></li>
            <li><a href="${root}links/index.html">Social Link Hub</a></li>
          </ul>
        </div>
      </div>
      <div style="border-top: 1px solid var(--border); padding-top: 16px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 0.82rem;">
        <span>&copy; 2026 ${escapeHtml(config.brand)}. Independent setup research &amp; recommendations.</span>
        <span>Product availability and pricing on Amazon and SaaS providers are subject to change.</span>
      </div>
    </div>
  </footer>

  <!-- 24/7 Automated DeskPilot Smart Advisor -->
  <button type="button" class="dp-advisor-fab" id="dp-advisor-toggle" aria-label="Open DeskPilot Smart Advisor">
    <span>Ask DeskPilot AI</span>
  </button>
  <aside class="dp-advisor-panel" id="dp-advisor-panel" aria-label="DeskPilot 24/7 Setup Advisor">
    <div class="dp-advisor-head">
      <div>
        <strong>DeskPilot 24/7 Setup Advisor</strong>
        <div style="font-size:0.75rem;color:#94A3B8;">Instant gear &amp; AI tool matching</div>
      </div>
      <button type="button" class="dp-advisor-close" id="dp-advisor-close" aria-label="Close advisor">&times;</button>
    </div>
    <div class="dp-advisor-body" id="dp-advisor-messages">
      <div class="dp-msg bot">
        Hi! Tell me what you're looking for—like <strong>noise-canceling headphones</strong>, a <strong>waterproof jacket</strong>, a <strong>cordless drill</strong>, <strong>home gym dumbbells</strong>, or <strong>AI creator tools</strong>—and I'll match you right away.
      </div>
    </div>
    <div class="dp-chip-row">
      <button type="button" class="dp-chip" data-ask="hot deals">Hot Deals</button>
      <button type="button" class="dp-chip" data-ask="best headphones">Headphones</button>
      <button type="button" class="dp-chip" data-ask="waterproof jacket">Apparel</button>
      <button type="button" class="dp-chip" data-ask="cordless drill">Tools</button>
      <button type="button" class="dp-chip" data-ask="home gym dumbbells">Sports</button>
      <button type="button" class="dp-chip" data-ask="ai tools for youtube shorts">AI stack</button>
    </div>
    <form class="dp-advisor-form" id="dp-advisor-form">
      <input type="text" id="dp-advisor-input" placeholder="Ask about gear, budget, or AI tools..." autocomplete="off">
      <button type="submit" class="btn btn-primary btn-sm">Send</button>
    </form>
  </aside>

  <script>
    window.DESKPILOT_DATA = ${JSON.stringify(catalogPayload)};
  </script>
  <script src="${root}assets/app.js"></script>
</body>
</html>`;
}
