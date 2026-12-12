#!/usr/bin/env python3
"""Configure DeskPilot YouTube channel branding (banner, description, keywords) via YouTube Data API v3."""

from pathlib import Path
import sys

BLOCKED_EXISTING_CHANNELS = {
    "UC-GtRnfciwAz4IS161yHgHA": "Stickman Fables",
    "UCCzzGwcMx5kwV4q4yHmP0fA": "Neon Emotions",
}

SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.force-ssl",
]

DESCRIPTION = """Smart buying guides & reviews across Electronics, Everyday Apparel, Tools & EDC, Sports & Fitness, Desk Setups, and AI Workflows.
Every video gives you real gear comparisons + time-saving picks — zero fluff.

All Curated Gear, Departments & AI Stack Hub:
https://deskpilot-hq.github.io/deskpilot/links/

Browse All 20+ Tested Picks:
https://deskpilot-hq.github.io/deskpilot/gear/

Disclosure: As an Amazon Associate and SaaS partner, DeskPilot earns from qualifying purchases at no extra cost to you."""

KEYWORDS = '"electronics review" "everyday apparel" "tools review" "home gym fitness" "desk setup" "AI tools" "amazon finds" "gear comparisons"'


def main() -> int:
    try:
        from google.auth.transport.requests import Request
        from google.oauth2.credentials import Credentials
        from googleapiclient.discovery import build
        from googleapiclient.http import MediaFileUpload
    except ImportError:
        print(
            "Missing packages. Run: python -m pip install --upgrade google-api-python-client google-auth-httplib2 google-auth-oauthlib",
            file=sys.stderr,
        )
        return 1

    root = Path(__file__).resolve().parent.parent
    banner_path = root / "youtube" / "channel-banner.jpg"
    if not banner_path.exists():
        print(f"ERROR: Banner file not found at {banner_path}", file=sys.stderr)
        return 1

    token_file = Path.home() / ".gemini" / "config" / "secrets" / "youtube_token_deskpilot.json"
    if not token_file.exists():
        print(f"ERROR: Token file not found at {token_file}", file=sys.stderr)
        return 1

    creds = Credentials.from_authorized_user_file(str(token_file), SCOPES)
    if creds.expired and creds.refresh_token:
        creds.refresh(Request())
        token_file.write_text(creds.to_json(), encoding="utf-8")

    youtube = build("youtube", "v3", credentials=creds, static_discovery=False, cache_discovery=False)

    resp = youtube.channels().list(part="snippet,brandingSettings", mine=True).execute()
    items = resp.get("items") or []
    if not items:
        print("ERROR: No YouTube channel found on this OAuth token.", file=sys.stderr)
        return 1

    ch = items[0]
    ch_id = ch["id"]
    ch_title = ch["snippet"].get("title", "")

    if ch_id in BLOCKED_EXISTING_CHANNELS:
        print(
            f"SAFETY BLOCK: Token points to existing channel '{ch_title}' ({ch_id}), not the new DeskPilot channel!",
            file=sys.stderr,
        )
        return 2

    print(f"Connected to channel: {ch_title} ({ch_id})")
    print("Uploading 2560x1440 channel banner...")
    banner_media = MediaFileUpload(str(banner_path), mimetype="image/jpeg")
    banner_resp = youtube.channelBanners().insert(media_body=banner_media).execute()
    banner_url = banner_resp["url"]

    branding = ch.get("brandingSettings", {})
    channel_cfg = branding.get("channel", {})
    image_cfg = branding.get("image", {})

    channel_cfg["description"] = DESCRIPTION
    channel_cfg["keywords"] = KEYWORDS
    channel_cfg["defaultLanguage"] = "en"
    image_cfg["bannerExternalUrl"] = banner_url

    youtube.channels().update(
        part="brandingSettings",
        body={
            "id": ch_id,
            "brandingSettings": {
                "channel": channel_cfg,
                "image": image_cfg,
            },
        },
    ).execute()

    print(f"SUCCESS: Channel '{ch_title}' updated!")
    print(f"Channel URL: https://www.youtube.com/channel/{ch_id}")
    print(f"Banner URL: {banner_url}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
