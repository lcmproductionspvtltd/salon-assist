"""AI style try-on.

With GEMINI_API_KEY set, the customer's photo plus a style prompt is sent to
Google's image model three times in parallel (the key never reaches the
browser). Without a key the endpoint returns local sample looks, so the feature
works with zero third-party calls. Uses only the standard library for HTTP.
"""
import asyncio
import json
import re
import urllib.parse
import urllib.request

from fastapi import APIRouter

from ..config import settings
from ..schemas import TryOnIn

router = APIRouter(prefix="/api/ai", tags=["ai"])

FALLBACK = [
    "/images/photo-1534528741775-53994a69daeb.jpg",
    "/images/photo-1507003211169-0a1dd7228f2d.jpg",
    "/images/photo-1517841905240-472988babdf9.jpg",
]
FLAVOURS = [
    "a stunning modern {c} variation, glowing natural light",
    "a stylish editorial {c} variation, soft studio lighting",
    "a trendy salon-quality {c} variation, magazine finish",
]


def _split_data_url(value: str) -> tuple[str, str]:
    match = re.match(r"data:(image/[\w.+-]+);base64,(.*)", value, re.S)
    return (match.group(1), match.group(2)) if match else ("image/jpeg", value)


def _generate_one(prompt: str, photo: str | None) -> str | None:
    """Blocking HTTP call; run in a worker thread."""
    parts: list[dict] = [{"text": prompt}]
    if photo:
        mime, data = _split_data_url(photo)
        parts.append({"inline_data": {"mime_type": mime, "data": data}})
    body = json.dumps({"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseModalities": ["IMAGE"]}}).encode()
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_IMAGE_MODEL}:generateContent?"
        + urllib.parse.urlencode({"key": settings.GEMINI_API_KEY})
    )
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=60) as resp:
        payload = json.loads(resp.read())
    for part in payload.get("candidates", [{}])[0].get("content", {}).get("parts", []):
        inline = part.get("inlineData") or part.get("inline_data")
        if inline:
            return f"data:{inline.get('mimeType', 'image/png')};base64,{inline['data']}"
    return None


@router.post("/tryon")
async def try_on(body: TryOnIn):
    if not settings.GEMINI_API_KEY:
        return {"images": FALLBACK, "source": "sample"}

    category = body.category.lower()
    base = (
        "Keep the same person, face and pose from the photo. Restyle only the {c}. Photorealistic portrait, 8k."
        if body.image_base64
        else "Photorealistic portrait of a person with {c}. 8k."
    )
    prompts = [(base + " Make it " + f + ".").format(c=category) for f in FLAVOURS]
    results = await asyncio.gather(
        *[asyncio.to_thread(_generate_one, p, body.image_base64) for p in prompts], return_exceptions=True
    )
    images = [r for r in results if isinstance(r, str)]
    if not images:
        return {"images": FALLBACK, "source": "sample"}
    while len(images) < 3:  # pad so the UI always shows a trio
        images.append(images[0])
    return {"images": images, "source": "gemini"}
