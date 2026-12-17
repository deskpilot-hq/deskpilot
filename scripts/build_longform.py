#!/usr/bin/env python3
"""Build a 16:9 1080p long-form DeskPilot YouTube video + 1280x720 thumbnail from 0-credit stills."""

from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def load_font(size: int, bold: bool = True) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = (
        [
            "C:/Windows/Fonts/segoeuib.ttf",
            "C:/Windows/Fonts/arialbd.ttf",
            "C:/Windows/Fonts/calibrib.ttf",
        ]
        if bold
        else [
            "C:/Windows/Fonts/segoeui.ttf",
            "C:/Windows/Fonts/arial.ttf",
            "C:/Windows/Fonts/calibri.ttf",
        ]
    )
    for fp in candidates:
        if Path(fp).exists():
            return ImageFont.truetype(fp, size)
    return ImageFont.load_default()


def ffprobe_duration(media_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        text=True,
    ).strip()
    return float(out)


def cover_resize(src: Path, dest: Path, width: int, height: int) -> None:
    """Center-crop and resize any image to exact (width, height) cleanly."""
    with Image.open(src) as im:
        im = im.convert("RGB")
        sw, sh = im.size
        target_ratio = width / height
        src_ratio = sw / sh
        if src_ratio > target_ratio:
            new_w = int(sh * target_ratio)
            left = (sw - new_w) // 2
            im = im.crop((left, 0, left + new_w, sh))
        else:
            new_h = int(sw / target_ratio)
            top = (sh - new_h) // 2
            im = im.crop((0, top, sw, top + new_h))
        im = im.resize((width, height), Image.Resampling.LANCZOS)
        im.save(dest, format="PNG")


def format_timestamp(seconds: float) -> str:
    sec = max(0, int(round(seconds)))
    m, s = divmod(sec, 60)
    return f"{m:02d}:{s:02d}"


def draw_rounded_box(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int, int, int],
    radius: int,
    fill: tuple[int, int, int, int],
    outline: tuple[int, int, int, int] | None = None,
    width: int = 2,
) -> None:
    draw.rounded_rectangle(xy, radius=radius, fill=fill, outline=outline, width=width)


def wrap_text(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.ImageFont, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    cur: list[str] = []
    for w in words:
        trial = " ".join(cur + [w])
        bbox = draw.textbbox((0, 0), trial, font=font)
        if bbox[2] - bbox[0] <= max_w or not cur:
            cur.append(w)
        else:
            lines.append(" ".join(cur))
            cur = [w]
    if cur:
        lines.append(" ".join(cur))
    return lines


def render_overlay(shot: dict, progress_ratio: float, out_png: Path) -> None:
    """Create a 1920x1080 transparent RGBA lower-third + chapter badge overlay."""
    w, h = 1920, 1080
    overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    font_badge = load_font(24, bold=True)
    font_rank = load_font(30, bold=True)
    font_title = load_font(46, bold=True)
    font_sub = load_font(28, bold=False)
    font_tier = load_font(24, bold=True)
    font_cta_big = load_font(62, bold=True)
    font_cta_sub = load_font(34, bold=False)

    # Subtle bottom gradient scrim
    scrim = Image.new("RGBA", (w, 340), (0, 0, 0, 0))
    sdraw = ImageDraw.Draw(scrim)
    for y in range(340):
        alpha = int(195 * (y / 340) ** 1.45)
        sdraw.line([(0, y), (w, y)], fill=(12, 16, 28, alpha))
    overlay.alpha_composite(scrim, (0, h - 340))

    # Top-left pill badge
    top_badge = shot.get("top_badge", "DESKPILOT · 2026 BUYER'S GUIDE")
    tb_box = draw.textbbox((0, 0), top_badge, font=font_badge)
    tb_w = (tb_box[2] - tb_box[0]) + 44
    draw_rounded_box(
        draw,
        (56, 48, 56 + tb_w, 100),
        radius=26,
        fill=(15, 23, 42, 215),
        outline=(20, 184, 166, 220),
        width=2,
    )
    draw.text((78, 60), top_badge, font=font_badge, fill=(240, 253, 250, 255))

    if shot.get("mode") == "cta":
        # Center end-card CTA
        card_xy = (290, 290, 1630, 760)
        draw_rounded_box(
            draw,
            card_xy,
            radius=28,
            fill=(15, 23, 42, 232),
            outline=(20, 184, 166, 240),
            width=3,
        )
        t1 = shot.get("title", "Full Comparison & Live Deals")
        t2 = shot.get("subtitle", "https://deskpilot.live")
        t3 = shot.get("tier", "Links in Description & Pinned Comment")

        b1 = draw.textbbox((0, 0), t1, font=font_cta_big)
        draw.text(((w - (b1[2] - b1[0])) // 2, 355), t1, font=font_cta_big, fill=(255, 255, 255, 255))

        b2 = draw.textbbox((0, 0), t2, font=font_title)
        pill_w = (b2[2] - b2[0]) + 72
        px0 = (w - pill_w) // 2
        draw_rounded_box(
            draw,
            (px0, 465, px0 + pill_w, 548),
            radius=40,
            fill=(13, 148, 136, 255),
        )
        draw.text((px0 + 36, 481), t2, font=font_title, fill=(255, 255, 255, 255))

        b3 = draw.textbbox((0, 0), t3, font=font_cta_sub)
        draw.text(((w - (b3[2] - b3[0])) // 2, 600), t3, font=font_cta_sub, fill=(203, 213, 225, 255))
    else:
        # Lower-third glass card
        rank = shot.get("rank", "")
        title = shot.get("title", "")
        subtitle = shot.get("subtitle", "")
        tier = shot.get("tier", "")

        card_x0, card_y0, card_x1, card_y1 = 56, 810, 1440, 1018
        draw_rounded_box(
            draw,
            (card_x0, card_y0, card_x1, card_y1),
            radius=22,
            fill=(15, 23, 42, 222),
            outline=(148, 163, 184, 110),
            width=2,
        )

        # Rank pill + Tier pill on row 1 inside card
        cx = card_x0 + 28
        cy = card_y0 + 22
        if rank:
            rb = draw.textbbox((0, 0), rank, font=font_rank)
            rw = (rb[2] - rb[0]) + 34
            draw_rounded_box(
                draw,
                (cx, cy, cx + rw, cy + 44),
                radius=22,
                fill=(245, 158, 11, 255),
            )
            draw.text((cx + 17, cy + 4), rank, font=font_rank, fill=(15, 23, 42, 255))
            cx += rw + 14

        if tier:
            trb = draw.textbbox((0, 0), tier, font=font_tier)
            trw = (trb[2] - trb[0]) + 30
            draw_rounded_box(
                draw,
                (cx, cy + 3, cx + trw, cy + 41),
                radius=19,
                fill=(13, 148, 136, 235),
            )
            draw.text((cx + 15, cy + 8), tier, font=font_tier, fill=(240, 253, 250, 255))

        # Main title + wrapped subtitle
        draw.text((card_x0 + 28, card_y0 + 78), title, font=font_title, fill=(255, 255, 255, 255))
        sub_lines = wrap_text(draw, subtitle, font_sub, 1320)
        if sub_lines:
            draw.text((card_x0 + 28, card_y0 + 138), sub_lines[0], font=font_sub, fill=(203, 213, 225, 255))

    # Bottom progress bar
    bar_h = 8
    draw.rectangle((0, h - bar_h, w, h), fill=(15, 23, 42, 180))
    fill_w = max(24, min(w, int(w * progress_ratio)))
    draw.rectangle((0, h - bar_h, fill_w, h), fill=(20, 184, 166, 255))

    overlay.save(out_png, format="PNG")


def render_segment(
    src_img: Path,
    overlay_png: Path,
    out_mp4: Path,
    duration: float,
    motion: str,
    tmp_dir: Path,
    idx: int,
) -> None:
    """Render one animated 1920x1080 Ken Burns segment with composited graphics."""
    canvas_png = tmp_dir / f"canvas-{idx:02d}.png"
    cover_resize(src_img, canvas_png, 2560, 1440)
    frames = max(30, int(round(duration * 30)))

    if motion == "zoom_out":
        zp = f"zoompan=z='1.12-0.12*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1920x1080:fps=30"
    elif motion == "pan_right":
        zp = f"zoompan=z='1.10':x='(iw-iw/zoom)*(on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s=1920x1080:fps=30"
    elif motion == "pan_left":
        zp = f"zoompan=z='1.10':x='(iw-iw/zoom)*(1-on/{frames})':y='ih/2-(ih/zoom/2)':d={frames}:s=1920x1080:fps=30"
    else:  # zoom_in
        zp = f"zoompan=z='1+0.12*on/{frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s=1920x1080:fps=30"

    vf = f"[0:v]{zp},format=rgba[bg];[bg][1:v]overlay=0:0,format=yuv420p[v]"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(canvas_png),
            "-i",
            str(overlay_png),
            "-filter_complex",
            vf,
            "-map",
            "[v]",
            "-t",
            f"{duration:.3f}",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "19",
            "-pix_fmt",
            "yuv420p",
            "-r",
            "30",
            str(out_mp4),
        ],
        check=True,
    )


def paste_rounded_card(
    base: Image.Image,
    inset_path: Path,
    pos: tuple[int, int],
    size: tuple[int, int],
    border_color: tuple[int, int, int, int],
) -> None:
    iw, ih = size
    with Image.open(inset_path) as im:
        im = im.convert("RGBA")
        sw, sh = im.size
        ratio = iw / ih
        if sw / sh > ratio:
            nw = int(sh * ratio)
            im = im.crop(((sw - nw) // 2, 0, (sw - nw) // 2 + nw, sh))
        else:
            nh = int(sw / ratio)
            im = im.crop((0, (sh - nh) // 2, sw, (sh - nh) // 2 + nh))
        im = im.resize((iw, ih), Image.Resampling.LANCZOS)

    mask = Image.new("L", (iw, ih), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, iw, ih), radius=24, fill=255)

    # Subtle drop shadow + border
    shadow = Image.new("RGBA", (iw + 24, ih + 24), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((12, 12, iw + 12, ih + 12), radius=26, fill=(0, 0, 0, 150))
    shadow = shadow.filter(ImageFilter.GaussianBlur(8))
    base.alpha_composite(shadow, (pos[0] - 8, pos[1] - 4))
    base.paste(im, pos, mask)

    border_layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    ImageDraw.Draw(border_layer).rounded_rectangle(
        (pos[0], pos[1], pos[0] + iw, pos[1] + ih),
        radius=24,
        outline=border_color,
        width=5,
    )
    base.alpha_composite(border_layer)


def generate_thumbnail(
    bg_path: Path,
    insets: list[Path],
    headline_lines: list[str],
    sub_pill: str,
    out_jpg: Path,
) -> None:
    """Create a 1280x720 high-contrast YouTube thumbnail."""
    w, h = 1280, 720
    tmp_bg = out_jpg.parent / "_thumb_bg.png"
    cover_resize(bg_path, tmp_bg, w, h)
    base = Image.open(tmp_bg).convert("RGBA")
    tmp_bg.unlink(missing_ok=True)

    # Dark horizontal vignette on left 68% for punchy headline contrast
    grad = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(grad)
    for x in range(w):
        t = max(0.0, min(1.0, (x - 220) / 720))
        alpha = int(235 * (1.0 - t) + 60 * t)
        gdraw.line([(x, 0), (x, h)], fill=(12, 18, 34, alpha))
    base.alpha_composite(grad)

    draw = ImageDraw.Draw(base)
    font_pill = load_font(30, bold=True)
    font_big = load_font(104, bold=True)
    font_med = load_font(76, bold=True)
    font_foot = load_font(32, bold=True)

    # Brand pill
    pb = draw.textbbox((0, 0), sub_pill, font=font_pill)
    pw = (pb[2] - pb[0]) + 46
    draw_rounded_box(draw, (64, 68, 64 + pw, 126), radius=29, fill=(20, 184, 166, 255))
    draw.text((87, 79), sub_pill, font=font_pill, fill=(15, 23, 42, 255))

    # Huge stacked text
    y = 158
    colors = [(255, 255, 255, 255), (250, 204, 21, 255), (226, 232, 240, 255)]
    fonts = [font_big, font_big, font_med]
    for idx, line in enumerate(headline_lines[:3]):
        f = fonts[idx]
        c = colors[idx]
        draw.text((68, y + 5), line, font=f, fill=(0, 0, 0, 190))
        draw.text((64, y), line, font=f, fill=c)
        bb = draw.textbbox((0, 0), line, font=f)
        y += (bb[3] - bb[1]) + 22

    # Bottom footer strip
    draw.text((66, 612), "TESTED PICKS · DESKPILOT.LIVE", font=font_foot, fill=(153, 246, 228, 255))

    # Product inset photos on the right
    if len(insets) >= 1 and insets[0].exists():
        paste_rounded_card(base, insets[0], (780, 68), (430, 275), (250, 204, 21, 255))
    if len(insets) >= 2 and insets[1].exists():
        paste_rounded_card(base, insets[1], (780, 376), (430, 275), (20, 184, 166, 255))

    out_jpg.parent.mkdir(parents=True, exist_ok=True)
    base.convert("RGB").save(out_jpg, format="JPEG", quality=94)


def main() -> int:
    parser = argparse.ArgumentParser(description="Build 16:9 1080p long-form YouTube MP4 from 0-credit stills.")
    parser.add_argument("--manifest", required=True, help="Path to manifest JSON")
    parser.add_argument("--audio", required=True, help="Path to narration .m4a/.wav")
    parser.add_argument("--out", required=True, help="Output MP4 path")
    parser.add_argument("--thumb", required=True, help="Output thumbnail JPEG path")
    args = parser.parse_args()

    manifest_path = Path(args.manifest).resolve()
    audio_path = Path(args.audio).resolve()
    out_mp4 = Path(args.out).resolve()
    out_thumb = Path(args.thumb).resolve()
    repo_root = Path(__file__).resolve().parent.parent

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    shots = manifest["shots"]
    audio_dur = ffprobe_duration(audio_path)
    total_video_dur = audio_dur + 2.5

    total_weight = sum(float(s.get("weight", 1.0)) for s in shots)
    durations = [total_video_dur * (float(s.get("weight", 1.0)) / total_weight) for s in shots]

    tmp_dir = out_mp4.parent / "_tmp_longform"
    if tmp_dir.exists():
        shutil.rmtree(tmp_dir)
    tmp_dir.mkdir(parents=True, exist_ok=True)

    try:
        chapters: list[dict] = []
        seen_chapters: set[str] = set()
        elapsed = 0.0
        seg_paths: list[Path] = []
        motions = ["zoom_in", "pan_right", "zoom_out", "pan_left"]

        for i, shot in enumerate(shots):
            dur = durations[i]
            chap = shot.get("chapter")
            if chap and chap not in seen_chapters:
                seen_chapters.add(chap)
                chapters.append({"time": format_timestamp(elapsed), "title": chap})

            progress_ratio = min(1.0, (elapsed + dur * 0.5) / total_video_dur)
            overlay_png = tmp_dir / f"overlay-{i:02d}.png"
            render_overlay(shot, progress_ratio, overlay_png)

            raw_img = Path(shot["image"])
            src_img = raw_img if raw_img.is_absolute() else (repo_root / raw_img)
            if not src_img.exists():
                raise FileNotFoundError(f"Shot image missing: {src_img}")

            seg_mp4 = tmp_dir / f"seg-{i:02d}.mp4"
            motion = shot.get("motion", motions[i % len(motions)])
            print(f"Rendering shot {i + 1}/{len(shots)} ({dur:.1f}s, {motion}) -> {shot.get('title', '')}")
            render_segment(src_img, overlay_png, seg_mp4, dur, motion, tmp_dir, i)
            seg_paths.append(seg_mp4)
            elapsed += dur

        concat_txt = tmp_dir / "concat.txt"
        concat_txt.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in seg_paths),
            encoding="utf-8",
        )
        silent_mp4 = tmp_dir / "video-silent.mp4"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_txt),
                "-c",
                "copy",
                str(silent_mp4),
            ],
            check=True,
        )

        # Pad audio slightly with silence to match video duration & normalize to -14 LUFS
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(silent_mp4),
                "-i",
                str(audio_path),
                "-filter_complex",
                f"[1:a]apad=whole_dur={total_video_dur:.3f},loudnorm=I=-14:TP=-1.5:LRA=11[a]",
                "-map",
                "0:v",
                "-map",
                "[a]",
                "-c:v",
                "copy",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-ar",
                "48000",
                "-shortest",
                "-movflags",
                "+faststart",
                str(out_mp4),
            ],
            check=True,
        )

        thumb_cfg = manifest["thumbnail"]
        bg_raw = Path(thumb_cfg["background"])
        bg_path = bg_raw if bg_raw.is_absolute() else (repo_root / bg_raw)
        inset_paths = [
            (Path(p) if Path(p).is_absolute() else (repo_root / p))
            for p in thumb_cfg.get("insets", [])
        ]
        generate_thumbnail(
            bg_path,
            inset_paths,
            thumb_cfg["headline"],
            thumb_cfg.get("pill", "DESKPILOT 2026"),
            out_thumb,
        )

        chapters_path = out_mp4.parent / "chapters.json"
        chapters_path.write_text(json.dumps(chapters, indent=2), encoding="utf-8")

        print(f"\nLong-form MP4 built: {out_mp4} ({total_video_dur:.1f}s)")
        print(f"Thumbnail built: {out_thumb}")
        print("YouTube Chapters:")
        for c in chapters:
            print(f"{c['time']} {c['title']}")
    finally:
        if tmp_dir.exists():
            shutil.rmtree(tmp_dir, ignore_errors=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
