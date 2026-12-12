import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSite } from "./build.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "config/site.json");

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help")) {
  console.log(`Usage:
  node scripts/update-affiliates.mjs [options]

Options:
  --amazon-tag=TAG           Your Amazon Associates tracking ID (e.g. deskpilot-20)
  --amazon-domain=DOMAIN     Amazon storefront domain (default: www.amazon.com)
  --base-url=URL             Live site URL (e.g. https://username.github.io/deskpilot)
  --form-endpoint=URL        Formspree / webhook endpoint for contact & newsletter forms
  --newsletter-url=URL       External beehiiv newsletter URL
  --email=ADDRESS            Contact email address
  --pinterest=URL            Pinterest profile URL
  --youtube=URL              YouTube channel URL
  --saas=SLUG=URL            Update a SaaS affiliate link (repeatable, e.g. --saas=elevenlabs=https://...)
`);
  process.exit(0);
}

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));

for (const arg of args) {
  if (arg.startsWith("--amazon-tag=")) {
    config.amazonTag = arg.slice("--amazon-tag=".length).trim();
  } else if (arg.startsWith("--amazon-domain=")) {
    config.amazonDomain = arg.slice("--amazon-domain=".length).trim();
  } else if (arg.startsWith("--base-url=")) {
    config.baseUrl = arg.slice("--base-url=".length).trim().replace(/\/$/, "");
  } else if (arg.startsWith("--form-endpoint=")) {
    config.formEndpoint = arg.slice("--form-endpoint=".length).trim();
  } else if (arg.startsWith("--newsletter-url=")) {
    config.newsletterUrl = arg.slice("--newsletter-url=".length).trim();
  } else if (arg.startsWith("--email=")) {
    config.contactEmail = arg.slice("--email=".length).trim();
  } else if (arg.startsWith("--pinterest=")) {
    config.social = config.social || {};
    config.social.pinterest = arg.slice("--pinterest=".length).trim();
  } else if (arg.startsWith("--youtube=")) {
    config.social = config.social || {};
    config.social.youtube = arg.slice("--youtube=".length).trim();
  } else if (arg.startsWith("--saas=")) {
    const rest = arg.slice("--saas=".length);
    const eqIdx = rest.indexOf("=");
    if (eqIdx === -1) {
      console.error(`Invalid --saas format: ${arg}. Expected --saas=slug=https://...`);
      process.exit(1);
    }
    const slug = rest.slice(0, eqIdx).trim();
    const url = rest.slice(eqIdx + 1).trim();
    config.saasLinks = config.saasLinks || {};
    config.saasLinks[slug] = { url, placeholder: false };
  }
}

fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + "\n", "utf8");
console.log("Updated config/site.json successfully.");
buildSite();
