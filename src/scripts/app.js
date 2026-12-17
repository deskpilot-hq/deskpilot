(function () {
  const data = window.DESKPILOT_DATA || { products: [], software: [], kits: [], formEndpoint: "", newsletterUrl: "" };
  const root = document.body.getAttribute("data-root") || "./";

  // 1. Mobile Navigation Drawer
  const menuBtn = document.getElementById("dp-menu-toggle");
  const nav = document.getElementById("dp-nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // 2. Outbound Affiliate Click Tracker (local analytics + GA4 event)
  function trackClick(kind, id, label) {
    try {
      const key = "deskpilot_clicks";
      const stats = JSON.parse(localStorage.getItem(key) || "{}");
      const k = `${kind}:${id}`;
      stats[k] = (stats[k] || 0) + 1;
      localStorage.setItem(key, JSON.stringify(stats));
    } catch (_) {}
    if (typeof window.gtag === "function") {
      window.gtag("event", "affiliate_click", {
        affiliate_kind: kind,
        item_id: id,
        link_label: label || "",
        page_path: window.location.pathname,
        event_category: "monetization",
        transport_type: "beacon"
      });
    }
  }

  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-track-id]");
    if (link) {
      const label = link.getAttribute("data-track-label") || (link.textContent || "").trim().slice(0, 60);
      trackClick(link.getAttribute("data-track-kind") || "outbound", link.getAttribute("data-track-id"), label);
    }
  });

  window.DeskPilotStats = function () {
    try {
      return JSON.parse(localStorage.getItem("deskpilot_clicks") || "{}");
    } catch (_) {
      return {};
    }
  };

  // 3. Live Filtering & Sorting on Gear, Deals & Software Catalog Pages
  function initCatalogFilter(containerId, searchId, catId, tierId, sortId) {
    const grid = document.getElementById(containerId);
    if (!grid) return;
    const searchEl = document.getElementById(searchId);
    const catEl = document.getElementById(catId);
    const tierEl = tierId ? document.getElementById(tierId) : null;
    const sortEl = sortId ? document.getElementById(sortId) : null;
    const pillsRoot = containerId === "dp-deals-grid" ? document.getElementById("dp-deals-pills") : null;
    const quickRoot = containerId === "dp-deals-grid" ? document.getElementById("dp-deals-quick") : null;
    const countEl = document.getElementById("dp-filter-count");
    let quickMode = "all";

    const cards = Array.from(grid.querySelectorAll("[data-item-card]"));
    cards.forEach((c, i) => c.setAttribute("data-orig-idx", String(i)));

    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get("cat");
    if (urlCat && catEl && Array.from(catEl.options).some((o) => o.value === urlCat)) {
      catEl.value = urlCat;
    }

    function syncPills() {
      if (!pillsRoot || !catEl) return;
      pillsRoot.querySelectorAll(".dp-filter-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.getAttribute("data-cat") === catEl.value);
      });
    }

    function applyFilter() {
      const q = (searchEl?.value || "").trim().toLowerCase();
      const cat = catEl?.value || "all";
      const tier = tierEl?.value || "all";
      const sortMode = sortEl?.value || "featured";

      if (sortEl) {
        const sorted = [...cards].sort((a, b) => {
          if (sortMode === "orders") return Number(b.getAttribute("data-orders") || 0) - Number(a.getAttribute("data-orders") || 0);
          if (sortMode === "discount") return Number(b.getAttribute("data-discount") || 0) - Number(a.getAttribute("data-discount") || 0);
          if (sortMode === "price-asc") return Number(a.getAttribute("data-price") || 0) - Number(b.getAttribute("data-price") || 0);
          if (sortMode === "price-desc") return Number(b.getAttribute("data-price") || 0) - Number(a.getAttribute("data-price") || 0);
          return Number(a.getAttribute("data-orig-idx") || 0) - Number(b.getAttribute("data-orig-idx") || 0);
        });
        sorted.forEach((c) => grid.appendChild(c));
      }

      let visible = 0;
      cards.forEach((card) => {
        const text = (card.getAttribute("data-search") || "").toLowerCase();
        const cardCat = card.getAttribute("data-cat") || "";
        const cardTier = card.getAttribute("data-tier") || "";
        const cardPrice = Number(card.getAttribute("data-price") || 0);
        const cardDiscount = Number(card.getAttribute("data-discount") || 0);
        const matchQ = !q || text.includes(q);
        const matchCat = cat === "all" || cardCat === cat;
        const matchTier = !tierEl || tier === "all" || cardTier === tier;
        const matchQuick =
          quickMode === "all" ||
          (quickMode === "under25" && cardPrice > 0 && cardPrice <= 25) ||
          (quickMode === "under50" && cardPrice > 0 && cardPrice <= 50) ||
          (quickMode === "off50" && cardDiscount >= 50);
        const show = matchQ && matchCat && matchTier && matchQuick;
        card.style.display = show ? "" : "none";
        if (show) visible++;
      });

      syncPills();
      if (countEl) {
        countEl.textContent = `Showing ${visible} of ${cards.length}`;
      }
    }

    pillsRoot?.addEventListener("click", (e) => {
      const pill = e.target.closest(".dp-filter-pill");
      if (!pill || !catEl) return;
      catEl.value = pill.getAttribute("data-cat") || "all";
      applyFilter();
    });

    quickRoot?.addEventListener("click", (e) => {
      const qBtn = e.target.closest(".dp-quick-pill");
      if (!qBtn) return;
      quickMode = qBtn.getAttribute("data-quick") || "all";
      quickRoot.querySelectorAll(".dp-quick-pill").forEach((b) => {
        b.classList.toggle("active", b === qBtn);
      });
      if (typeof window.gtag === "function") {
        window.gtag("event", "deal_quick_filter", {
          filter_value: quickMode,
          page_path: window.location.pathname
        });
      }
      applyFilter();
    });

    searchEl?.addEventListener("input", applyFilter);
    catEl?.addEventListener("change", applyFilter);
    tierEl?.addEventListener("change", applyFilter);
    sortEl?.addEventListener("change", applyFilter);
    applyFilter();
  }

  initCatalogFilter("dp-gear-grid", "dp-gear-search", "dp-gear-cat", "dp-gear-tier", null);
  initCatalogFilter("dp-deals-grid", "dp-deals-search", "dp-deals-cat", null, "dp-deals-sort");
  initCatalogFilter("dp-soft-grid", "dp-soft-search", "dp-soft-cat", null, null);

  // 4. 30-Second Setup & AI Stack Finder Quiz
  const quizRoot = document.getElementById("dp-quiz-root");
  if (quizRoot) {
    const answers = { role: "remote", budget: "budget", pain: "eye", goal: "focus" };

    quizRoot.addEventListener("click", (e) => {
      const btn = e.target.closest(".quiz-opt");
      if (!btn) return;
      const group = btn.getAttribute("data-q");
      const val = btn.getAttribute("data-val");
      answers[group] = val;
      quizRoot.querySelectorAll(`.quiz-opt[data-q="${group}"]`).forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });

    const submitQuiz = document.getElementById("dp-quiz-submit");
    const resultBox = document.getElementById("dp-quiz-result");

    function scoreQuiz() {
      const scoredProducts = data.products.map((p) => {
        let s = 1;
        const kw = (p.keywords || []).join(" ");
        if (answers.budget === "budget" && p.priceTier === "$") s += 5;
        if (answers.budget === "mid" && (p.priceTier === "$$" || p.priceTier === "$")) s += 4;
        if (answers.budget === "pro" && p.priceTier === "$$$") s += 5;
        if (answers.role === "creator" && (kw.includes("youtube") || kw.includes("mic") || kw.includes("camera"))) s += 5;
        if (answers.role === "nomad" && (kw.includes("nomad") || kw.includes("portable") || kw.includes("travel"))) s += 6;
        if (answers.role === "builder" && (kw.includes("coding") || kw.includes("ergonomic") || kw.includes("pro"))) s += 4;
        if (answers.pain === "eye" && kw.includes("glare")) s += 5;
        if (answers.pain === "neck" && (kw.includes("neck") || kw.includes("posture") || kw.includes("desk"))) s += 5;
        if (answers.pain === "audio" && kw.includes("mic")) s += 6;
        if (answers.pain === "cables" && (kw.includes("cable") || kw.includes("hub"))) s += 6;
        return { item: p, score: s };
      }).sort((a, b) => b.score - a.score).slice(0, 3);

      const scoredSoft = data.software.map((t) => {
        let s = 1;
        const kw = (t.keywords || []).join(" ");
        if (answers.goal === "youtube" && (kw.includes("youtube") || kw.includes("video") || kw.includes("tts"))) s += 6;
        if (answers.goal === "seo" && (kw.includes("seo") || kw.includes("newsletter") || kw.includes("writing"))) s += 6;
        if (answers.goal === "automate" && (kw.includes("automation") || kw.includes("chatbot") || kw.includes("notion"))) s += 6;
        if (answers.goal === "focus" && (kw.includes("notion") || kw.includes("vpn"))) s += 5;
        if (answers.role === "nomad" && kw.includes("vpn")) s += 5;
        return { item: t, score: s };
      }).sort((a, b) => b.score - a.score).slice(0, 2);

      const gearHtml = scoredProducts.map(({ item }) => `
        <div class="card">
          ${item.image ? `<div class="card-photo"><img src="${root}assets/images/${item.image}" alt="${item.name}" loading="lazy"></div>` : ""}
          <div class="badge-row">
            <span class="badge badge-amber">${item.tierLabel}</span>
            <span class="badge">${item.categoryLabel}</span>
          </div>
          <h3>${item.name}</h3>
          <p style="font-size:0.88rem;color:var(--muted);margin:0;">${item.bestFor}</p>
          <div class="price-box">
            <span class="price-range">${item.approxRange || item.tierLabel}</span>
            <span class="price-note">Live price on Amazon</span>
          </div>
          <div class="card-actions">
            <a class="btn btn-amazon btn-sm" href="${item.affiliateUrl}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="amazon" data-track-id="${item.id}">Check Price on Amazon</a>
            <a class="btn btn-outline btn-sm" href="${root}gear/${item.slug}/index.html">Read Review</a>
          </div>
        </div>
      `).join("");

      const softHtml = scoredSoft.map(({ item }) => `
        <div class="card">
          <div class="badge-row">
            <span class="badge badge-indigo">AI &amp; SaaS</span>
            <span class="badge">${item.categoryLabel}</span>
          </div>
          <h3>${item.name}</h3>
          <p style="font-size:0.9rem;color:var(--muted);margin:0;">${item.tagline}</p>
          <div class="card-actions">
            <a class="btn btn-saas btn-sm" href="${item.affiliateUrl}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="saas" data-track-id="${item.id}">${item.ctaText}</a>
            <a class="btn btn-outline btn-sm" href="${root}software/${item.slug}/index.html">Tool Breakdown</a>
          </div>
        </div>
      `).join("");

      const summaryText = [
        "DESKPILOT PERSONALIZED BLUEPRINT",
        "Physical Gear:",
        ...scoredProducts.map((x) => `- ${x.item.name} (${x.item.tierLabel}): ${x.item.affiliateUrl}`),
        "AI & SaaS Stack:",
        ...scoredSoft.map((x) => `- ${x.item.name}: ${x.item.affiliateUrl}`)
      ].join("\n");

      resultBox.innerHTML = `
        <div class="card" style="margin-top:24px;border-color:var(--teal);background:#F0FDFA;">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <span class="badge badge-teal">Your Custom Blueprint Ready</span>
              <h2 style="margin:6px 0 4px;">Recommended Gear + AI Stack</h2>
              <p style="margin:0;color:var(--muted);">Tailored to your workflow, pain points, and budget tier.</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="dp-copy-blueprint">Copy My Blueprint</button>
          </div>
          <h3 style="margin-top:12px;">1. Recommended Physical Hardware (Amazon)</h3>
          <div class="grid-3">${gearHtml}</div>
          <h3 style="margin-top:16px;">2. Recommended AI &amp; SaaS Stack</h3>
          <div class="grid-2">${softHtml}</div>
        </div>
      `;

      const copyBtn = document.getElementById("dp-copy-blueprint");
      copyBtn?.addEventListener("click", () => {
        navigator.clipboard?.writeText(summaryText).then(() => {
          copyBtn.textContent = "Copied!";
          setTimeout(() => (copyBtn.textContent = "Copy My Blueprint"), 1800);
        });
      });

      if (typeof window.gtag === "function") {
        window.gtag("event", "quiz_complete", {
          quiz_role: answers.role,
          quiz_budget: answers.budget,
          quiz_pain: answers.pain,
          quiz_goal: answers.goal
        });
      }
    }

    submitQuiz?.addEventListener("click", scoreQuiz);
  }

  // 5. 24/7 Automated Smart Advisor Widget
  const toggleBtn = document.getElementById("dp-advisor-toggle");
  const panel = document.getElementById("dp-advisor-panel");
  const closeBtn = document.getElementById("dp-advisor-close");
  const msgBox = document.getElementById("dp-advisor-messages");
  const form = document.getElementById("dp-advisor-form");
  const input = document.getElementById("dp-advisor-input");

  function appendMsg(html, sender) {
    if (!msgBox) return;
    const div = document.createElement("div");
    div.className = `dp-msg ${sender}`;
    div.innerHTML = html;
    msgBox.appendChild(div);
    msgBox.scrollTop = msgBox.scrollHeight;
  }

  function answerQuery(raw) {
    const q = raw.toLowerCase().trim();
    if (!q) return;

    if (typeof window.gtag === "function") {
      window.gtag("event", "advisor_query", {
        query_length: q.length,
        page_path: window.location.pathname
      });
    }

    if (q.includes("affiliate") || q.includes("commission") || q.includes("disclosure")) {
      appendMsg(
        `DeskPilot is 100% reader-supported. Clicking an Amazon or SaaS link never raises your price, and our picks follow our <a href="${root}disclosure/index.html">editorial disclosure policy</a>.`,
        "bot"
      );
      return;
    }

    const tokens = q.split(/\s+/).filter((w) => w.length > 1);
    const prodHits = data.products
      .map((p) => {
        const hay = `${p.name} ${p.bestFor} ${p.categoryLabel} ${(p.keywords || []).join(" ")}`.toLowerCase();
        const score = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 2 : 0), 0) +
          (q.includes("budget") && p.priceTier === "$" ? 3 : 0) +
          (q.includes("pro") && p.priceTier === "$$$" ? 2 : 0);
        return { kind: "product", item: p, score };
      })
      .filter((x) => x.score > 0);

    const softHits = data.software
      .map((s) => {
        const hay = `${s.name} ${s.tagline} ${s.categoryLabel} ${(s.keywords || []).join(" ")}`.toLowerCase();
        const score = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 2 : 0), 0);
        return { kind: "software", item: s, score };
      })
      .filter((x) => x.score > 0);

    const dealHits = (data.deals || [])
      .map((d) => {
        const hay = `${d.title} ${d.categoryLabel} aliexpress deal discount`.toLowerCase();
        const isHotReq = q.includes("deal") || q.includes("hot") || q.includes("discount") || q.includes("aliexpress") || q.includes("cheap");
        const tokenScore = tokens.reduce((acc, t) => acc + (hay.includes(t) ? 2 : 0), 0);
        const popBoost = isHotReq && d.orders > 500 ? 2 : 0;
        const score = tokenScore + popBoost;
        return { kind: "deal", item: d, score };
      })
      .filter((x) => x.score > 0);

    const combined = [...prodHits, ...softHits, ...dealHits]
      .sort((a, b) => b.score - a.score || (b.item.orders || 0) - (a.item.orders || 0))
      .slice(0, 4);

    if (combined.length === 0) {
      appendMsg(
        `I didn't find an exact keyword match for "<em>${raw.replace(/</g, "&lt;")}</em>", but you can browse <a href="${root}deals/index.html"><strong>Live AliExpress Deals</strong></a>, take our <a href="${root}finder/index.html"><strong>30-Second Setup Finder</strong></a>, or submit a <a href="${root}contact/index.html">custom desk request</a>.`,
        "bot"
      );
      return;
    }

    const cards = combined
      .map(({ kind, item }) => {
        if (kind === "deal") {
          const shortTitle = item.title.length > 58 ? `${item.title.slice(0, 55).trim()}...` : item.title;
          const priceStr = item.priceUsd ? "$" + Number(item.priceUsd).toFixed(2) : "Live Price";
          const discStr = item.discPct ? ` (-${item.discPct}% OFF)` : "";
          return `<a class="dp-mini-card" href="${item.url}" target="_blank" rel="nofollow sponsored noopener" data-track-kind="aliexpress" data-track-id="ae-${item.id}"><strong>${shortTitle}</strong><span>AliExpress Live Deal · ${priceStr}${discStr}</span></a>`;
        }
        const href = kind === "product" ? `${root}gear/${item.slug}/index.html` : `${root}software/${item.slug}/index.html`;
        const tag = kind === "product" ? `${item.tierLabel} · Amazon` : `${item.categoryLabel} · SaaS`;
        return `<a class="dp-mini-card" href="${href}"><strong>${item.name}</strong><span>${tag} — ${item.bestFor}</span></a>`;
      })
      .join("");

    appendMsg(`Here are the top DeskPilot matches for you:${cards}`, "bot");
  }

  toggleBtn?.addEventListener("click", () => {
    panel?.classList.toggle("open");
    if (panel?.classList.contains("open")) input?.focus();
  });
  closeBtn?.addEventListener("click", () => panel?.classList.remove("open"));

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value.trim();
    if (!val) return;
    appendMsg(val.replace(/</g, "&lt;"), "user");
    input.value = "";
    setTimeout(() => answerQuery(val), 120);
  });

  document.querySelectorAll(".dp-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const q = chip.getAttribute("data-ask") || "";
      appendMsg(q, "user");
      setTimeout(() => answerQuery(q), 100);
    });
  });

  // 6. Automated Newsletter & Custom Setup Request Forms
  async function handleFormSubmit(formEl, statusEl, successHtml) {
    formEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const formData = new FormData(formEl);
      const payload = Object.fromEntries(formData.entries());

      if (data.formEndpoint) {
        try {
          const res = await fetch(data.formEndpoint, {
            method: "POST",
            headers: { Accept: "application/json", "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          if (!res.ok) throw new Error("Submit error");
        } catch (_) {
          // Graceful local fallback below
        }
      }

      try {
        const saved = JSON.parse(localStorage.getItem("deskpilot_submissions") || "[]");
        saved.push({ ...payload, ts: new Date().toISOString() });
        localStorage.setItem("deskpilot_submissions", JSON.stringify(saved));
      } catch (_) {}

      statusEl.innerHTML = successHtml;
      formEl.reset();
    });
  }

  const newsForm = document.getElementById("dp-newsletter-form");
  const newsStatus = document.getElementById("dp-newsletter-status");
  if (newsForm && newsStatus) {
    handleFormSubmit(
      newsForm,
      newsStatus,
      `<div class="notice-ok">You're in! Here is your quick-start checklist: <a href="${root}guides/cable-management-ergonomics-checklist/index.html" style="color:#115E59;text-decoration:underline;">Open 15-Minute Desk Blueprint &rarr;</a></div>`
    );
  }

  const contactForm = document.getElementById("dp-contact-form");
  const contactStatus = document.getElementById("dp-contact-status");
  if (contactForm && contactStatus) {
    handleFormSubmit(
      contactForm,
      contactStatus,
      `<div class="notice-ok">Request received! While we review custom notes, try our <a href="${root}finder/index.html" style="color:#115E59;text-decoration:underline;">30-Second Setup Finder</a> for instant gear + AI tool matches.</div>`
    );
  }

  // 7. Pastel UI Motion: Scroll Progress Bar, Header Elevation, Staggered Scroll Reveals & Subtle Card Tilt
  const progressBar = document.createElement("div");
  progressBar.className = "dp-scroll-progress";
  document.body.prepend(progressBar);

  const header = document.querySelector(".site-header");
  const stickyCta = document.getElementById("dp-sticky-cta");
  function onScroll() {
    const doc = document.documentElement;
    const max = doc.scrollHeight - doc.clientHeight;
    const pct = max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0;
    progressBar.style.width = `${pct}%`;
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    if (stickyCta) {
      const showSticky = window.scrollY > 360;
      stickyCta.classList.toggle("visible", showSticky);
      document.body.classList.toggle("has-sticky-cta", showSticky);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealTargets = Array.from(
    document.querySelectorAll(".card, .hero-panel, .stat-item, .faq-item, .hub-link, .newsletter-box, .quiz-card")
  );

  if (!prefersReduced && "IntersectionObserver" in window) {
    revealTargets.forEach((el, idx) => {
      el.classList.add("dp-reveal");
      el.style.transitionDelay = `${(idx % 4) * 55}ms`;
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("dp-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );
    revealTargets.forEach((el) => io.observe(el));
  }

  // Subtle 3D interactive tilt on desktop cards
  if (!prefersReduced && window.matchMedia && window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `translateY(-6px) perspective(900px) rotateX(${(-y * 4).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }
})();
