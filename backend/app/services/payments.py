"""A small, honest mock payment gateway.

No money moves, but the inputs are validated the way a real gateway would:
Luhn check, expiry in the future, CVV length. Card 4000 0000 0000 0002 is always
declined so the failure path can be tested from the UI.
"""
import re
from dataclasses import dataclass
from datetime import date

from fastapi import HTTPException

DECLINE_TEST_CARD = "4000000000000002"
METHOD_LABELS = {"card": "CREDIT CARD", "apple": "APPLE PAY", "cash": "CASH"}


@dataclass
class PaymentResult:
    method: str
    status: str
    last4: str | None = None


def luhn_valid(number: str) -> bool:
    digits = [int(d) for d in number][::-1]
    total = 0
    for i, d in enumerate(digits):
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        total += d
    return total % 10 == 0


def _expiry_ok(expiry: str) -> bool:
    match = re.fullmatch(r"\s*(\d{1,2})\s*/\s*(\d{2})\s*", expiry or "")
    if not match:
        return False
    month, year = int(match.group(1)), 2000 + int(match.group(2))
    if not 1 <= month <= 12:
        return False
    today = date.today()
    return (year, month) >= (today.year, today.month)


def charge(method: str, card_number: str | None = None, expiry: str | None = None, cvv: str | None = None) -> PaymentResult:
    if method not in METHOD_LABELS:
        raise HTTPException(400, "Unsupported payment method.")
    if method == "cash":
        return PaymentResult(METHOD_LABELS[method], "Pay at venue")
    if method == "apple":
        return PaymentResult(METHOD_LABELS[method], "Paid")

    number = re.sub(r"\D", "", card_number or "")
    if not 13 <= len(number) <= 19 or not luhn_valid(number):
        raise HTTPException(402, "Card number looks invalid. Please check and try again.")
    if not _expiry_ok(expiry or ""):
        raise HTTPException(402, "Card has expired or the expiry date is invalid.")
    if not re.fullmatch(r"\d{3,4}", cvv or ""):
        raise HTTPException(402, "CVV must be 3 or 4 digits.")
    if number == DECLINE_TEST_CARD:
        raise HTTPException(402, "Your card was declined by the bank.")
    return PaymentResult(METHOD_LABELS[method], "Paid", number[-4:])
