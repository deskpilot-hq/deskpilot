#!/usr/bin/env python3
"""Burn punchy short-form ASS captions onto a 1080x1920 vertical video using FFmpeg."""

import argparse
import os
import subprocess
import tempfile
from pathlib import Path


def fmt_ass_time(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = int(sec % 60)
    cs = int(round((sec - int(sec)) * 100))
    if cs >= 100:
        cs = 99
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def build_ass(words: list[str], audio_duration: float) -> str:
    header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: ShortBold,Arial Black,76,&H00FFFFFF,&H0000D4FF,&H000F172A,&H80000000,-1,0,0,0,100,100,0,0,1,7,2,2,70,70,380,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    chunks = [words[i : i + 3] for i in range(0, len(words), 3)]
    total_chars = sum(len(" ".join(c)) + 2 for c in chunks)
    t = 0.12
    usable = max(1.0, audio_duration - 0.35)
    lines = [header]

    for c in chunks:
        weight = (len(" ".join(c)) + 2) / total_chars
        dur = usable * weight
        start = t
        end = min(audio_duration, t + dur)
        t = end
        txt = " ".join(c).upper()
        lines.append(f"Dialogue: 0,{fmt_ass_time(start)},{fmt_ass_time(end)},ShortBold,,0,0,0,,{txt}")

    return "\n".join(lines) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--video", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--text", required=True)
    ap.add_argument("--audio-duration", type=float, required=True)
    args = ap.parse_args()

    words = args.text.split()
    ass_content = build_ass(words, args.audio_duration)

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    with tempfile.NamedTemporaryFile("w", suffix=".ass", delete=False, encoding="utf-8") as tf:
        tf.write(ass_content)
        ass_path = tf.name

    try:
        escaped_ass = ass_path.replace("\\", "/").replace(":", "\\:")
        cmd = [
            "ffmpeg",
            "-y",
            "-i",
            args.video,
            "-vf",
            f"ass='{escaped_ass}'",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "18",
            "-c:a",
            "copy",
            str(out_path),
        ]
        subprocess.run(cmd, check=True)
    finally:
        if os.path.exists(ass_path):
            os.remove(ass_path)

    print(f"Captioned Short saved -> {out_path} ({out_path.stat().st_size} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
