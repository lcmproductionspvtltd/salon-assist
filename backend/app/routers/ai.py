"""AI style try-on.

With GEMINI_API_KEY set, the customer's photo plus a style prompt is sent to
Google's image model three times (three variations). The key never reaches the
browser. Without a key the endpoint returns curated sample looks so the feature
still demos end to end.
"""
import asyncio
import re

import httpx
from fastapi import APIRouter

from ..config import settings
from ..schemas import TryOnIn

router = APIRouter(prefix="/api/ai", tags=["ai"])

FALLBACK = [
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=400",
    "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&q=80&w=400",
]
FLAVOURS = [
    "a stunning modern {c} variation, glowing natural light",
    "a stylish editorial {c} variation, soft studio lighting",
    "a trendy salon-quality {c} variation, magazine finish",
]


def _split_data_url(value: str) -> tuple[str, str]:
    match = re.match(r"data:(image/[\w.+-]+);base64,(.*)", value, re.S)
    return (match.group(1), match.group(2)) if match else ("image/jpeg", value)


async def _generate_one(client: httpx.AsyncClient, prompt: str, photo: str | None) -> str | None:
    parts: list[dict] = [{"text": prompt}]
    if photo:
        mime, data = _split_data_url(photo)
        parts.append({"inline_data": {"mime_type": mime, "data": data}})
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{settings.GEMINI_IMAGE_MODEL}:generateContent"
    resp = await client.post(
        url,
        params={"key": settings.GEMINI_API_KEY},
        json={"contents": [{"role": "user", "parts": parts}], "generationConfig": {"responseModalities": ["IMAGE"]}},
    )
    resp.raise_for_status()
    for part in resp.json().get("candidates", [{}])[0].get("content", {}).get("parts", []):
        inline = part.get("inlineData") or part.get("inline_data")
        if inline:
            return f"data:{inline.get('mimeType', 'image/png')};base64,{inline['data']}"
    return None


@router.post("/tryon")
async def try_on(body: TryOnIn):
    category = body.category.lower()
    if not settings.GEMINI_API_KEY:
        return {"images": FALLBACK, "source": "sample"}

    base = "Keep the same person, face and pose from the photo. Restyle only the {c}. Photorealistic portrait, 8k." if body.image_base64 else "Photorealistic portrait of a person with {c}. 8k."
    prompts = [(base + " Make it " + f + ".").format(c=category) for f in FLAVOURS]
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            results = await asyncio.gather(*[_generate_one(client, p, body.image_base64) for p in prompts], return_exceptions=True)
        images = [r for r in results if isinstance(r, str)]
    except httpx.HTTPError:
        images = []
    if not images:
        return {"images": FALLBACK, "source": "sample"}
    while len(images) < 3:  # pad so the UI always shows a trio
        images.append(images[0])
    return {"images": images, "source": "gemini"}

