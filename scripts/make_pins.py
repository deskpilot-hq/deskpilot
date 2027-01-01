import os
import textwrap
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "src", "images")
OUT_DIR = os.path.join(ROOT, "marketing", "pinterest-images")
os.makedirs(OUT_DIR, exist_ok=True)


def load_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


BOLD_FONTS = [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
    r"C:\Windows\Fonts\calibrib.ttf",
]
REG_FONTS = [
    r"C:\Windows\Fonts\segoeui.ttf",
    r"C:\Windows\Fonts\arial.ttf",
    r"C:\Windows\Fonts\calibri.ttf",
]

FONT_TAG = load_font(BOLD_FONTS, 24)
FONT_TITLE = load_font(BOLD_FONTS, 54)
FONT_SUB = load_font(REG_FONTS, 30)
FONT_CTA = load_font(BOLD_FONTS, 28)
FONT_BRAND = load_font(BOLD_FONTS, 24)

PINS = [
    (
        "pin-01.jpg",
        "kit-minimalist-remote-desk.webp",
        "SETUP BLUEPRINT",
        "5-Piece Minimalist Desk Upgrade That Fixes Eye Strain & Clutter",
        "Ergonomic arm, glare-free light, tactile keys & Notion workflow",
        "GET THE FULL BLUEPRINT ->",
        "#0F766E",
    ),
    (
        "pin-02.jpg",
        "kit-creator-audio-video-studio.webp",
        "CREATOR STUDIO",
        "Turn Any Bedroom Corner Into a YouTube & Podcast Studio",
        "Dynamic mic + soft key light + Descript & ElevenLabs AI stack",
        "SEE THE CREATOR KIT ->",
        "#4338CA",
    ),
    (
        "pin-03.jpg",
        "kit-ai-builder-workstation.webp",
        "AI WORKSTATION",
        "Inside the Solo AI Builder Desk: Gear + Automation Stack",
        "Standing desk stamina paired with Make.com & CustomGPT agents",
        "EXPLORE THIS STACK ->",
        "#0F766E",
    ),
    (
        "pin-04.jpg",
        "kit-digital-nomad-pack.webp",
        "CARRY-ON OFFICE",
        "The 1.5-Pound Portable Office for Digital Nomads",
        "Eye-level laptop stand, 1-cable USB-C hub & NordVPN safety",
        "VIEW NOMAD PACK ->",
        "#B45309",
    ),
    (
        "pin-05.jpg",
        "hero-desk.webp",
        "2026 BUYING GUIDE",
        "Clean Remote Desk Setup Blueprint on Any Budget (2026)",
        "Budget ($) vs Pro ($$$) picks for posture, light & tidy cords",
        "READ THE FULL GUIDE ->",
        "#0F766E",
    ),
    (
        "pin-06.jpg",
        "prod-fifine-k688-mic.webp",
        "AUDIO COMPARISON",
        "FIFINE K688 vs Shure MV7+: Best Creator Mics Compared",
        "Dynamic USB/XLR microphones for untreated rooms & Shorts",
        "SEE THE WINNER ->",
        "#4338CA",
    ),
    (
        "pin-07.jpg",
        "prod-benq-screenbar-halo.webp",
        "EYE COMFORT",
        "BenQ ScreenBar vs Quntis Pro: Are Light Bars Worth It?",
        "Zero screen glare comparison for late-night remote work",
        "COMPARE BOTH PICKS ->",
        "#B45309",
    ),
    (
        "pin-08.jpg",
        "prod-keychron-k2-pro.webp",
        "AI & SAAS STACK",
        "The Ultimate AI & SaaS Productivity Stack for Creators",
        "6 essential tools for voice, captions, SEO writing & newsletters",
        "EXPLORE THE 6 TOOLS ->",
        "#4338CA",
    ),
    (
        "pin-09.jpg",
        "prod-huanuo-dual-monitor-arm.webp",
        "15-MIN CHECKLIST",
        "15-Minute Desk Ergonomics & Cable Management Checklist",
        "Align screen height, fix neck posture & hide messy cords fast",
        "OPEN FREE CHECKLIST ->",
        "#0F766E",
    ),
    (
        "pin-10.jpg",
        "prod-logitech-mx-master-3s.webp",
        "FREE SETUP QUIZ",
        "30-Second Desk & AI Setup Finder (Custom Blueprint)",
        "Answer 4 quick questions to match your budget & daily work",
        "TAKE THE 30-SEC QUIZ ->",
        "#0F766E",
    ),
    (
        "pin-11.jpg",
        "prod-sony-wh1000xm5.webp",
        "ELECTRONICS 2026",
        "Best Everyday Electronics & Travel Tech Worth Buying",
        "ANC headphones, 200W laptop power banks & single-cable hubs",
        "SEE TOP ELECTRONICS ->",
        "#4338CA",
    ),
    (
        "pin-12.jpg",
        "prod-columbia-watertight-jacket.webp",
        "APPAREL STAPLES",
        "Best Durable Everyday Apparel & All-Weather Jackets",
        "Packable seam-sealed rain shells & 6.75 oz heavyweight tees",
        "EXPLORE APPAREL ->",
        "#0F766E",
    ),
    (
        "pin-13.jpg",
        "prod-dewalt-20v-cordless-drill.webp",
        "TOOLS & REPAIR",
        "Essential Home & Tech Repair Tools Every Builder Needs",
        "20V MAX cordless drill driver & 64-bit iFixit toolkit",
        "VIEW TOOL PICKS ->",
        "#B45309",
    ),
    (
        "pin-14.jpg",
        "prod-bowflex-selecttech-552.webp",
        "SPORTS & FITNESS",
        "Best Compact Home Gym & Muscle Recovery Gear (2026)",
        "5–52.5 lb adjustable dumbbells & Theragun deep recovery",
        "SEE FITNESS PICKS ->",
        "#0F766E",
    ),
    (
        "pin-15.jpg",
        "prod-ugreen-nexode-100w-gan.webp",
        "DAILY TECH PICK",
        "One 100W GaN Charger Replaces 4 Heavy Power Bricks",
        "3 USB-C + 1 USB-A fast-charging cube for laptops & travel",
        "CHECK LIVE PRICE ->",
        "#4338CA",
    ),
    (
        "pin-16.jpg",
        "prod-carhartt-rain-defender-hoodie.webp",
        "APPAREL PICK",
        "This 13-oz Heavyweight Hoodie Makes Rain Bead Right Off",
        "Carhartt Rain Defender fleece with triple seams & hidden pocket",
        "CHECK LIVE PRICE ->",
        "#0F766E",
    ),
    (
        "pin-17.jpg",
        "prod-fanttik-e1-max-screwdriver.webp",
        "TOOLS & EDC PICK",
        "Why Tech Builders Swear By This Pop-Up Electric Screwdriver",
        "50 S2 magnetic bits, dual torque & USB-C charging for laptops & PCs",
        "CHECK LIVE PRICE ->",
        "#B45309",
    ),
    (
        "pin-18.jpg",
        "prod-ugreen-nexode-100w-gan.webp",
        "LIVE DEALS",
        "50+ Trending Desk, Tech & EDC Deals Updated Daily",
        "Verified live USD prices & discounts across 5 departments",
        "SHOP LIVE DEALS ->",
        "#E11D48",
    ),
    (
        "pin-19.jpg",
        "prod-urevo-strol-2e-walking-pad.webp",
        "SPORTS & WFH",
        "Hit 10,000 Steps While Working From Home With This 2-in-1 Pad",
        "2.25 HP quiet under-desk treadmill up to 6.2 MPH & 265 lb capacity",
        "CHECK LIVE PRICE ->",
        "#0F766E",
    ),
    (
        "pin-20.jpg",
        "prod-elgato-stream-deck-mk2.webp",
        "DESK PERIPHERALS",
        "15 LCD Macro Keys That Speed Up Your Entire Desk Workflow",
        "Elgato Stream Deck MK.2 with detachable USB-C & app profiles",
        "CHECK LIVE PRICE ->",
        "#4338CA",
    ),
    (
        "pin-21.jpg",
        "prod-anker-maggo-qi2-station.webp",
        "TRAVEL TECH",
        "One Pocket Cube Charges Your Phone, Watch & Earbuds Fast",
        "Anker MagGo 3-in-1 Qi2 15W foldable station + 40W USB-C brick",
        "CHECK LIVE PRICE ->",
        "#0F766E",
    ),
    (
        "pin-22.jpg",
        "prod-columbia-steens-mountain-fleece.webp",
        "APPAREL PICK",
        "The Cozy 250g Fleece Layer Built for Chilly Offices & Travel",
        "Columbia Steens Mountain 2.0 full-zip fleece with zip pockets",
        "CHECK LIVE PRICE ->",
        "#0F766E",
    ),
    (
        "pin-23.jpg",
        "prod-leatherman-wave-plus.webp",
        "TOOLS & EDC",
        "18 Locking Tools Packed Into One 4-Inch Pocket Multitool",
        "Leatherman Wave Plus with replaceable wire cutters & 25-yr warranty",
        "CHECK LIVE PRICE ->",
        "#B45309",
    ),
    (
        "pin-24.jpg",
        "prod-owala-freesip-32oz.webp",
        "SPORTS & FITNESS",
        "24-Hour Ice Cold Hydration With a Hidden Built-In Straw",
        "Owala FreeSip 32 oz leak-proof bottle for gym, desk & daily carry",
        "CHECK LIVE PRICE ->",
        "#0F766E",
    ),
    (
        "pin-25.jpg",
        "prod-ocoopa-hand-warmers-ut2.webp",
        "WINTER BESTSELLER",
        "Snap-Apart Magnetic Hand Warmers That Last All Morning",
        "OCOOPA UT2s 2-pack rechargeable warmers + USB-C phone backup",
        "STAY WARM TODAY ->",
        "#B45309",
    ),
    (
        "pin-26.jpg",
        "prod-dreo-atom-one-space-heater.webp",
        "WINTER HOME OFFICE",
        "Warm Any Cold Desk Corner Quietly in Just 2 Seconds",
        "Dreo Atom One 1500W ceramic heater with ECO mode & tip-over safety",
        "CHECK LIVE PRICE ->",
        "#4338CA",
    ),
    (
        "pin-27.jpg",
        "prod-ember-mug-2-smart-mug.webp",
        "WINTER DESK LUXURY",
        "Never Drink Cold Coffee at Your Desk Again This Winter",
        "Ember Mug 2 14 oz holds 120°F-145°F all day on its coaster",
        "SEE FULL REVIEW ->",
        "#0F766E",
    ),
    (
        "pin-28.jpg",
        "prod-levoit-dual-150-humidifier.webp",
        "WINTER DESK COMFORT",
        "Stop Space Heaters From Drying Out Your Home Office Air",
        "LEVOIT Dual 150 3L top-fill cool mist humidifier runs 25 hours",
        "CHECK LIVE PRICE ->",
        "#0F766E",
    ),
    (
        "pin-29.jpg",
        "prod-cosori-coffee-mug-warmer.webp",
        "WINTER DESK PICK",
        "Keep Any Coffee Mug Steaming Hot at Your Desk for Under $35",
        "COSORI 24W digital touch mug warmer with 77°F-194°F plate & auto shutoff",
        "CHECK LIVE PRICE ->",
        "#B45309",
    ),
    (
        "pin-30.jpg",
        "prod-renpho-eyeris-1-eye-massager.webp",
        "WINTER RECOVERY",
        "Reset Tired Winter Screen Eyes in Just 15 Minutes a Day",
        "RENPHO Eyeris 1 heated 107°F compression eye massager + Bluetooth audio",
        "CHECK LIVE PRICE ->",
        "#4338CA",
    ),
]

W, H = 1000, 1500
PHOTO_H = 830

for out_name, src_name, tag, title, sub, cta, accent in PINS:
    canvas = Image.new("RGB", (W, H), "#FAFAF8")
    draw = ImageDraw.Draw(canvas)

    src_path = os.path.join(IMG_DIR, src_name)
    photo = Image.open(src_path).convert("RGB")
    photo = ImageOps.fit(photo, (W, PHOTO_H), method=Image.Resampling.LANCZOS)
    canvas.paste(photo, (0, 0))

    # Subtle bottom card frame
    draw.rectangle([0, PHOTO_H, W, H], fill="#FFFFFF")
    draw.rectangle([0, PHOTO_H, W, PHOTO_H + 8], fill=accent)

    # Top-left pill badge over photo
    tag_bbox = draw.textbbox((0, 0), tag, font=FONT_TAG)
    tw = tag_bbox[2] - tag_bbox[0]
    th = tag_bbox[3] - tag_bbox[1]
    draw.rounded_rectangle([48, 44, 48 + tw + 44, 44 + th + 26], radius=999, fill="#0F172A")
    draw.text((70, 54), tag, font=FONT_TAG, fill="#FFFFFF")

    # Wrapped editorial title
    lines = textwrap.wrap(title, width=28)
    y = PHOTO_H + 46
    for line in lines[:3]:
        draw.text((56, y), line, font=FONT_TITLE, fill="#0F172A")
        y += 66

    # Subline
    sub_lines = textwrap.wrap(sub, width=48)
    y += 14
    for sline in sub_lines[:2]:
        draw.text((56, y), sline, font=FONT_SUB, fill="#475569")
        y += 40

    # CTA Pill Button + Brand mark at bottom
    cta_bbox = draw.textbbox((0, 0), cta, font=FONT_CTA)
    cw = cta_bbox[2] - cta_bbox[0]
    btn_y = H - 140
    draw.rounded_rectangle([56, btn_y, 56 + cw + 64, btn_y + 72], radius=16, fill=accent)
    draw.text((88, btn_y + 18), cta, font=FONT_CTA, fill="#FFFFFF")

    draw.text((W - 220, btn_y + 22), "DESKPILOT", font=FONT_BRAND, fill="#64748B")

    out_path = os.path.join(OUT_DIR, out_name)
    canvas.save(out_path, "JPEG", quality=90, optimize=True)
    print(f"Saved {out_name}: {os.path.getsize(out_path)} bytes")
