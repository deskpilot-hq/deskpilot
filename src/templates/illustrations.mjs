export function renderIllustration(type = "desk", accent = "#0F766E") {
  const stroke = "#0F172A";
  const muted = "#94A3B8";
  const soft = "#E2E8F0";

  const shapes = {
    lightbar: `
      <rect x="24" y="34" width="112" height="58" rx="6" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.2"/>
      <rect x="30" y="40" width="100" height="46" rx="3" fill="#F1F5F9"/>
      <rect x="40" y="24" width="80" height="8" rx="4" fill="${accent}"/>
      <path d="M52 32 L38 78 L122 78 L108 32 Z" fill="${accent}" opacity="0.14"/>
      <rect x="70" y="92" width="20" height="10" fill="${soft}" stroke="${stroke}" stroke-width="2"/>
      <rect x="54" y="102" width="52" height="6" rx="3" fill="${stroke}"/>
    `,
    mouse: `
      <rect x="54" y="24" width="52" height="82" rx="26" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <line x1="80" y1="24" x2="80" y2="56" stroke="${stroke}" stroke-width="2"/>
      <rect x="76" y="36" width="8" height="16" rx="4" fill="${accent}"/>
      <rect x="49" y="58" width="6" height="20" rx="3" fill="${accent}" opacity="0.8"/>
      <path d="M62 84 Q80 94 98 84" fill="none" stroke="${muted}" stroke-width="2"/>
    `,
    keyboard: `
      <rect x="20" y="40" width="120" height="54" rx="8" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="28" y="48" width="14" height="10" rx="2" fill="${accent}"/>
      <rect x="46" y="48" width="12" height="10" rx="2" fill="${soft}"/>
      <rect x="62" y="48" width="12" height="10" rx="2" fill="${soft}"/>
      <rect x="78" y="48" width="12" height="10" rx="2" fill="${soft}"/>
      <rect x="94" y="48" width="12" height="10" rx="2" fill="${soft}"/>
      <rect x="110" y="48" width="22" height="10" rx="2" fill="${soft}"/>
      <rect x="28" y="62" width="18" height="10" rx="2" fill="${soft}"/>
      <rect x="50" y="62" width="14" height="10" rx="2" fill="${soft}"/>
      <rect x="68" y="62" width="14" height="10" rx="2" fill="${soft}"/>
      <rect x="86" y="62" width="14" height="10" rx="2" fill="${soft}"/>
      <rect x="104" y="62" width="28" height="10" rx="2" fill="${accent}" opacity="0.75"/>
      <rect x="28" y="76" width="18" height="10" rx="2" fill="${soft}"/>
      <rect x="50" y="76" width="54" height="10" rx="2" fill="${stroke}" opacity="0.85"/>
      <rect x="108" y="76" width="24" height="10" rx="2" fill="${soft}"/>
    `,
    mic: `
      <rect x="64" y="22" width="32" height="50" rx="16" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <line x1="68" y1="36" x2="92" y2="36" stroke="${accent}" stroke-width="2"/>
      <line x1="68" y1="44" x2="92" y2="44" stroke="${accent}" stroke-width="2"/>
      <line x1="68" y1="52" x2="92" y2="52" stroke="${accent}" stroke-width="2"/>
      <path d="M52 52 C52 78, 108 78, 108 52" fill="none" stroke="${stroke}" stroke-width="2.4"/>
      <line x1="80" y1="73" x2="80" y2="96" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="56" y="96" width="48" height="8" rx="4" fill="${accent}"/>
    `,
    arm: `
      <rect x="22" y="30" width="50" height="34" rx="4" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.2"/>
      <rect x="88" y="30" width="50" height="34" rx="4" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.2"/>
      <path d="M47 64 L66 84 L80 84 L94 84 L113 64" fill="none" stroke="${accent}" stroke-width="4" stroke-linecap="round"/>
      <line x1="80" y1="84" x2="80" y2="102" stroke="${stroke}" stroke-width="3.5"/>
      <rect x="62" y="100" width="36" height="8" rx="3" fill="${stroke}"/>
    `,
    desk: `
      <rect x="22" y="44" width="116" height="12" rx="4" fill="${accent}" opacity="0.2" stroke="${stroke}" stroke-width="2.2"/>
      <rect x="34" y="56" width="8" height="44" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.2"/>
      <rect x="118" y="56" width="8" height="44" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.2"/>
      <rect x="26" y="100" width="24" height="6" rx="3" fill="${stroke}"/>
      <rect x="110" y="100" width="24" height="6" rx="3" fill="${stroke}"/>
      <path d="M80 22 L73 32 L87 32 Z" fill="${accent}"/>
      <path d="M80 78 L73 68 L87 68 Z" fill="${accent}"/>
    `,
    dock: `
      <rect x="24" y="48" width="112" height="30" rx="6" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="36" y="59" width="14" height="8" rx="2" fill="${accent}"/>
      <rect x="56" y="59" width="14" height="8" rx="2" fill="${soft}" stroke="${stroke}" stroke-width="1.5"/>
      <rect x="76" y="59" width="14" height="8" rx="2" fill="${soft}" stroke="${stroke}" stroke-width="1.5"/>
      <rect x="96" y="59" width="28" height="8" rx="2" fill="${stroke}"/>
      <path d="M136 63 L148 63 C152 63 152 92 126 92" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>
    `,
    light: `
      <rect x="46" y="24" width="68" height="46" rx="8" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="54" y="32" width="52" height="30" rx="4" fill="${accent}" opacity="0.18"/>
      <circle cx="80" cy="47" r="9" fill="${accent}" opacity="0.7"/>
      <line x1="80" y1="70" x2="80" y2="98" stroke="${stroke}" stroke-width="3"/>
      <rect x="58" y="98" width="44" height="8" rx="4" fill="${stroke}"/>
    `,
    stand: `
      <path d="M38 88 L64 36 L122 66" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="48" y1="88" x2="114" y2="88" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
      <line x1="64" y1="36" x2="106" y2="88" stroke="${muted}" stroke-width="2.4"/>
      <rect x="64" y="30" width="58" height="6" rx="3" transform="rotate(26 64 36)" fill="${accent}"/>
    `,
    mat: `
      <rect x="22" y="34" width="116" height="64" rx="10" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="28" y="40" width="104" height="52" rx="6" fill="#F1F5F9"/>
      <rect x="28" y="40" width="104" height="12" rx="4" fill="${accent}" opacity="0.22"/>
      <circle cx="114" cy="46" r="5" fill="${accent}"/>
      <rect x="58" y="64" width="44" height="14" rx="4" fill="#FFFFFF" stroke="${stroke}" stroke-width="1.8"/>
    `,
    "ai-voice": `
      <rect x="26" y="28" width="108" height="74" rx="14" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="44" y="54" width="8" height="22" rx="4" fill="${accent}"/>
      <rect x="58" y="42" width="8" height="46" rx="4" fill="${accent}"/>
      <rect x="72" y="36" width="8" height="58" rx="4" fill="${stroke}"/>
      <rect x="86" y="46" width="8" height="38" rx="4" fill="${accent}"/>
      <rect x="100" y="52" width="8" height="26" rx="4" fill="${accent}"/>
    `,
    video: `
      <rect x="24" y="28" width="112" height="72" rx="10" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <polygon points="68,46 68,74 94,60" fill="${accent}"/>
      <rect x="36" y="84" width="88" height="6" rx="3" fill="${soft}"/>
      <rect x="36" y="84" width="46" height="6" rx="3" fill="${accent}"/>
    `,
    workspace: `
      <rect x="24" y="28" width="112" height="74" rx="10" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <rect x="34" y="40" width="26" height="50" rx="4" fill="#F1F5F9" stroke="${soft}" stroke-width="1.5"/>
      <rect x="66" y="40" width="28" height="22" rx="4" fill="${accent}" opacity="0.25"/>
      <rect x="98" y="40" width="28" height="22" rx="4" fill="${soft}"/>
      <rect x="66" y="68" width="60" height="22" rx="4" fill="#F8FAFC" stroke="${soft}" stroke-width="1.5"/>
    `,
    newsletter: `
      <rect x="24" y="34" width="112" height="64" rx="10" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <path d="M28 40 L80 72 L132 40" fill="none" stroke="${accent}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="126" cy="34" r="10" fill="${accent}"/>
      <path d="M122 34 L125 37 L131 31" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
    `,
    writing: `
      <rect x="30" y="24" width="86" height="82" rx="8" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <line x1="44" y1="42" x2="96" y2="42" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>
      <line x1="44" y1="56" x2="102" y2="56" stroke="${muted}" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="44" y1="68" x2="90" y2="68" stroke="${muted}" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="44" y1="80" x2="82" y2="80" stroke="${muted}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M104 88 L128 64 L136 72 L112 96 L100 99 Z" fill="${accent}" stroke="${stroke}" stroke-width="2"/>
    `,
    security: `
      <path d="M80 22 L122 38 L122 64 C122 86, 102 100, 80 108 C58 100, 38 86, 38 64 L38 38 Z" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <path d="M80 34 L110 46 L110 64 C110 80, 96 90, 80 96 C64 90, 50 80, 50 64 L50 46 Z" fill="${accent}" opacity="0.16"/>
      <path d="M67 64 L76 73 L95 54" fill="none" stroke="${accent}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    `,
    automation: `
      <circle cx="44" cy="44" r="14" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <circle cx="116" cy="44" r="14" fill="${accent}" opacity="0.22" stroke="${accent}" stroke-width="2.4"/>
      <circle cx="80" cy="88" r="14" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <path d="M58 44 L102 44 M52 56 L72 76 M108 56 L88 76" stroke="${accent}" stroke-width="2.4" stroke-linecap="round"/>
    `,
    chatbot: `
      <rect x="26" y="28" width="108" height="64" rx="14" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4"/>
      <path d="M48 92 L48 106 L66 92" fill="#FFFFFF" stroke="${stroke}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="58" cy="60" r="6" fill="${accent}"/>
      <circle cx="80" cy="60" r="6" fill="${accent}"/>
      <circle cx="102" cy="60" r="6" fill="${accent}"/>
    `
  };

  const inner = shapes[type] || shapes.desk;
  return `<svg viewBox="0 0 160 120" width="160" height="120" role="img" aria-hidden="true" class="dp-art">${inner}</svg>`;
}
