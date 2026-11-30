"""Search relevance, quality ranking and recommendations."""
import re
from collections import Counter

from ..models import Vendor

# How many reviews it takes before we trust a vendor's own average more than the
# marketplace average. Stops a 5.0 with 3 reviews outranking a 4.9 with 200.
CONFIDENCE_REVIEWS = 40


def _tokens(text: str) -> list[str]:
    return [t for t in re.split(r"[^a-z0-9]+", (text or "").lower()) if len(t) > 1]


def bayesian_rating(rating: float, count: int, global_mean: float) -> float:
    """IMDb-style weighted rating."""
    return (count / (count + CONFIDENCE_REVIEWS)) * rating + (CONFIDENCE_REVIEWS / (count + CONFIDENCE_REVIEWS)) * global_mean


def global_mean(vendors: list[Vendor]) -> float:
    rated = [v.rating for v in vendors if v.reviews_count]
    return sum(rated) / len(rated) if rated else 4.5


def text_relevance(query: str, vendor: Vendor) -> float:
    """0 means no match. A full-phrase name hit scores highest, then token hits by field weight."""
    q = (query or "").strip().lower()
    if not q:
        return 1.0
    score = 0.0
    if q in vendor.name.lower():
        score += 5
    if q in vendor.type.lower():
        score += 3
    for s in vendor.services:
        if not s.is_active:
            continue
        if q in s.category.lower():
            score += 3
        if q in s.name.lower():
            score += 2
    for token in _tokens(q):
        if token in _tokens(vendor.name):
            score += 1.5
        if token in _tokens(vendor.address):
            score += 0.5
        if any(token in _tokens(s.name + " " + s.category) for s in vendor.services):
            score += 1
    return score


def location_boost(location: str, vendor: Vendor) -> float:
    tokens = set(_tokens(location))
    if not tokens:
        return 0.0
    haystack = set(_tokens(vendor.address + " " + vendor.city))
    return 0.35 if tokens & haystack else 0.0


def recommend(vendors: list[Vendor], interests: Counter, limit: int = 3) -> list[Vendor]:
    """Content-based recommendations.

    interests: category -> weight, built from the user's preferred services and
    the categories of services they have actually booked before.
    """
    mean = global_mean(vendors)
    total = sum(interests.values()) or 1

    def score(v: Vendor) -> float:
        quality = bayesian_rating(v.rating, v.reviews_count, mean)
        categories = {s.category for s in v.services if s.is_active}
        affinity = sum(w for cat, w in interests.items() if cat in categories) / total
        freshness = 0.1 if v.badge == "New Addition" else 0.0
        return quality + 0.8 * affinity + freshness

    return sorted(vendors, key=score, reverse=True)[:limit]
