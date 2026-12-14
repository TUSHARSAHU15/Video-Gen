#!/usr/bin/env python3
"""Synthesize a batch of scenes locally using Kokoro-82M ONNX."""

import argparse
import json
import re
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro


def clean_tts_text(text: str) -> str:
    cleaned = re.sub(r"<[^>]+>", " ", text or "")
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--model", required=True)
    parser.add_argument("--voices", required=True)
    parser.add_argument("--batch-json", required=True)
    args = parser.parse_args()

    items = json.loads(Path(args.batch_json).read_text(encoding="utf-8"))
    kokoro = Kokoro(args.model, args.voices)
    available_voices = set(kokoro.get_voices())

    for item in items:
        text = clean_tts_text(item["text"])
        if not text:
            raise ValueError("Empty scene text passed to Kokoro TTS")
        voice = item.get("voice", "hm_omega")
        if voice not in available_voices:
            voice = "hm_omega"
        lang = item.get("lang", "hi" if voice.startswith("h") else "en-us")
        speed = float(item.get("speed", 1.04))

        samples, sample_rate = kokoro.create(text, voice=voice, speed=speed, lang=lang)
        sf.write(item["out_wav"], samples, sample_rate)


if __name__ == "__main__":
    main()
