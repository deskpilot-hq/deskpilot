import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SECRETS_PATH = path.join(os.homedir(), ".gemini", "config", "secrets", "aliexpress_api.json");
const OUT_PATH = path.join(ROOT, "data", "aliexpress-deals.json");
const API_URL = "https://api-sg.aliexpress.com/sync";

const QUERIES = [
  { category: "desk", categoryLabel: "Desk Gear", keywords: "monitor light bar desk lamp" },
  { category: "desk", categoryLabel: "Desk Gear", keywords: "ergonomic monitor arm laptop stand" },
  { category: "desk", categoryLabel: "Desk Gear", keywords: "wireless mechanical keyboard mouse" },
  { category: "electronics", categoryLabel: "Electronics", keywords: "100w gan usb c fast charger" },
  { category: "electronics", categoryLabel: "Electronics", keywords: "usb c hub docking station 4k" },
  { category: "electronics", categoryLabel: "Electronics", keywords: "anc wireless bluetooth headphones" },
  { category: "tools", categoryLabel: "Tools & EDC", keywords: "electric precision screwdriver set" },
  { category: "tools", categoryLabel: "Tools & EDC", keywords: "edc multitool pocket repair kit" },
  { category: "sports", categoryLabel: "Sports & Fitness", keywords: "percussive massage gun muscle" },
  { category: "sports", categoryLabel: "Sports & Fitness", keywords: "home gym resistance fitness workout" },
  { category: "apparel", categoryLabel: "Clothing & Apparel", keywords: "waterproof rain jacket outdoor windbreaker" },
  { category: "apparel", categoryLabel: "Clothing & Apparel", keywords: "heavyweight hoodie fleece jacket" },
  { category: "electronics", categoryLabel: "Electronics", keywords: "rechargeable magnetic hand warmer winter" },
  { category: "desk", categoryLabel: "Desk Gear", keywords: "coffee mug warmer heated desk pad winter" },
  { category: "apparel", categoryLabel: "Clothing & Apparel", keywords: "winter thermal fleece gloves heated vest" }
];

const NON_ENGLISH_RE = /\b(caricabatterie|ricarica|auricolari|cuffie|lampada|felpa|giacca|cacciavite|cavo|per|para|con|cargador|destornillador)\b/i;

function signParams(params, appSecret) {
  const keys = Object.keys(params).filter((k) => k !== "sign" && params[k] !== undefined && params[k] !== "");
  keys.sort();
  const base = keys.map((k) => `${k}${params[k]}`).join("");
  return crypto.createHmac("sha256", appSecret).update(base, "utf8").digest("hex").toUpperCase();
}

async function callAliExpress(method, extraParams, creds) {
  const params = {
    app_key: String(creds.appKey),
    method,
    timestamp: String(Date.now()),
    sign_method: "sha256",
    format: "json",
    v: "2.0",
    ...Object.fromEntries(Object.entries(extraParams).map(([k, v]) => [k, String(v)]))
  };
  params.sign = signParams(params, creds.appSecret);

  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(params).toString()
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Non-JSON response (${res.status}): ${text.slice(0, 300)}`);
  }
  return json;
}

function extractProducts(json, method) {
  if (json.error_response) {
    return { error: json.error_response, products: [] };
  }
  const respKey = `${method.replaceAll(".", "_")}_response`;
  const root = json[respKey] || json;
  const respResult = root?.resp_result;
  if (respResult && respResult.resp_code && respResult.resp_code !== 200) {
    return { error: respResult, products: [] };
  }
  const rawProducts = respResult?.result?.products?.product ?? respResult?.result?.products ?? [];
  const list = Array.isArray(rawProducts) ? rawProducts : rawProducts ? [rawProducts] : [];
  return { error: null, products: list };
}

function formatPrice(val) {
  const num = Number.parseFloat(String(val ?? "").replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(num) || num <= 0) return "";
  return `$${num.toFixed(2)}`;
}

function isCleanEnglishTitle(title) {
  if (!title || title.length < 12) return false;
  if (NON_ENGLISH_RE.test(title)) return false;
  const asciiChars = (title.match(/[\x20-\x7E]/g) || []).length;
  return asciiChars / title.length >= 0.92;
}

async function main() {
  if (!fs.existsSync(SECRETS_PATH)) {
    throw new Error(`Missing AliExpress credentials file at ${SECRETS_PATH}`);
  }
  const creds = JSON.parse(fs.readFileSync(SECRETS_PATH, "utf8"));
  if (!creds.appKey || !creds.appSecret) {
    throw new Error("Invalid aliexpress_api.json: appKey and appSecret required");
  }

  const seen = new Set();
  const deals = [];
  const errors = [];

  for (const q of QUERIES) {
    const queryParams = {
      keywords: q.keywords,
      tracking_id: creds.trackingId || "default",
      target_currency: "USD",
      target_language: "EN",
      page_no: "1",
      page_size: "12",
      sort: "LAST_VOLUME_DESC"
    };

    let method = "aliexpress.affiliate.hotproduct.query";
    let json = await callAliExpress(method, queryParams, creds);
    let { error, products } = extractProducts(json, method);

    if (error || products.length === 0) {
      if (error) errors.push(`${q.keywords} (${method}): ${JSON.stringify(error)}`);
      method = "aliexpress.affiliate.product.query";
      json = await callAliExpress(method, queryParams, creds);
      const fallback = extractProducts(json, method);
      if (fallback.error) {
        errors.push(`${q.keywords} (${method}): ${JSON.stringify(fallback.error)}`);
        continue;
      }
      products = fallback.products;
    }

    let kept = 0;
    for (const p of products) {
      if (kept >= 5) break;
      const id = String(p.product_id || "");
      const title = String(p.product_title || "").trim();
      const promo = String(p.promotion_link || "");
      const salePrice = formatPrice(p.target_sale_price || p.sale_price);
      const imageUrl = String(p.product_main_image_url || "");
      if (!id || seen.has(id) || !promo || !salePrice || !imageUrl || !isCleanEnglishTitle(title)) continue;

      seen.add(id);
      const originalPrice = formatPrice(p.target_original_price || p.original_price);
      deals.push({
        id,
        title,
        category: q.category,
        categoryLabel: q.categoryLabel,
        salePrice,
        originalPrice: originalPrice && originalPrice !== salePrice ? originalPrice : "",
        discount: String(p.discount || "").trim(),
        orders: Number(p.lastest_volume || p.volume || 0) || 0,
        rating: String(p.evaluate_rate || "").trim(),
        imageUrl,
        promotionLink: promo
      });
      kept++;
    }
  }

  // Sort within each department by orders descending while preserving department order
  const deptOrder = ["desk", "electronics", "tools", "sports", "apparel"];
  deals.sort((a, b) => {
    const da = deptOrder.indexOf(a.category);
    const db = deptOrder.indexOf(b.category);
    if (da !== db) return da - db;
    return b.orders - a.orders;
  });

  const payload = {
    updatedAt: new Date().toISOString(),
    count: deals.length,
    deals
  };
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");

  console.log(`AliExpress sync finished: ${deals.length} deals saved -> data/aliexpress-deals.json`);
  if (errors.length > 0 && deals.length === 0) {
    console.error("API responses:", errors.join("\n"));
  }
}

main().catch((err) => {
  console.error("AliExpress sync error:", err.message);
  process.exit(1);
});
