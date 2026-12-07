import re
import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import OtpCode, Service, Staff, User, Vendor
from ..schemas import BusinessRegisterIn, LoginIn, OtpRequestIn, RegisterIn, SocialAuthIn
from ..security import create_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])

OTP_TTL = timedelta(minutes=10)
OTP_RESEND_GAP = timedelta(seconds=30)
OTP_MAX_ATTEMPTS = 5

DEFAULT_HOURS = {d: "09:00 AM - 09:00 PM" for d in ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]} | {"Sunday": "Closed"}
TYPE_IMAGES = {
    "Salon": "/images/photo-1560066984-138dadb4c035.jpg",
    "Spa": "/images/photo-1540555700478-4be289fbecef.jpg",
    "Nails": "/images/photo-1604654894610-df63bc536371.jpg",
    "Automotive": "/images/photo-1487754180451-c456f719a1fc.jpg",
    "Home Services": "/images/photo-1621905251189-08b45d6a269e.jpg",
    "Pet Grooming": "/images/photo-1516734212186-a967f81ad0d7.jpg",
    "Other": "/images/photo-1521590832167-7bcbfaa6381f.jpg",
}
# First service a new business gets, in its own category, so it is bookable right away.
TYPE_STARTER_SERVICE = {
    "Salon": ("Consultation & Style Advice", "Hair Styling"),
    "Spa": ("Wellness Consultation", "Spa & Massage"),
    "Nails": ("Nail Consultation", "Nails & Beauty"),
    "Automotive": ("Vehicle Inspection", "Car Care"),
    "Home Services": ("Site Visit & Quote", "Home Services"),
    "Pet Grooming": ("Pet Grooming Consultation", "Pet Grooming"),
    "Other": ("Consultation", "General"),
}


def normalize_phone(phone: str) -> str:
    return re.sub(r"[^\d+]", "", phone)


def user_dict(u: User) -> dict:
    return {
        "id": u.id,
        "name": u.name,
        "email": u.email,
        "phone": u.phone,
        "role": u.role,
        "city": u.city,
        "avatar_url": u.avatar_url,
        "preferred_services": u.preferred_services or [],
        "vendor_id": u.vendor.id if u.vendor else None,
    }


def _session(u: User) -> dict:
    return {"token": create_token(u), "user": user_dict(u)}


def _consume_otp(db: Session, phone: str, code: str) -> None:
    otp = db.scalars(
        select(OtpCode).where(OtpCode.phone == normalize_phone(phone), OtpCode.used.is_(False)).order_by(OtpCode.created_at.desc())
    ).first()
    if not otp:
        raise HTTPException(400, "Please request a verification code first.")
    expires = otp.expires_at if otp.expires_at.tzinfo else otp.expires_at.replace(tzinfo=timezone.utc)
    if expires < datetime.now(timezone.utc):
        raise HTTPException(400, "This code has expired. Please request a new one.")
    if otp.attempts >= OTP_MAX_ATTEMPTS:
        raise HTTPException(429, "Too many wrong attempts. Please request a new code.")
    if not secrets.compare_digest(otp.code, code.strip()):
        otp.attempts += 1
        db.commit()
        raise HTTPException(400, f"Invalid OTP code. {OTP_MAX_ATTEMPTS - otp.attempts} attempts left.")
    otp.used = True


def _ensure_email_free(db: Session, email: str) -> None:
    if db.scalar(select(User.id).where(User.email == email)):
        raise HTTPException(409, "An account with this email already exists. Please log in.")


@router.post("/login")
def login(body: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == body.email))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(401, "Incorrect email or password.")
    if body.role == "business" and user.role != "business":
        raise HTTPException(403, "This is a customer account. Use the Customer Portal tab.")
    return _session(user)


@router.post("/otp")
def request_otp(body: OtpRequestIn, db: Session = Depends(get_db)):
    phone = normalize_phone(body.phone)
    last = db.scalars(select(OtpCode).where(OtpCode.phone == phone).order_by(OtpCode.created_at.desc())).first()
    now = datetime.now(timezone.utc)
    if last:
        created = last.created_at if last.created_at.tzinfo else last.created_at.replace(tzinfo=timezone.utc)
        if now - created < OTP_RESEND_GAP:
            raise HTTPException(429, "Please wait a few seconds before requesting another code.")
    code = f"{secrets.randbelow(10_000):04d}"
    db.add(OtpCode(phone=phone, code=code, expires_at=now + OTP_TTL))
    db.commit()
    # No SMS provider is configured, so in demo mode the code is handed back to the UI.
    return {"sent": True, "expires_in": int(OTP_TTL.total_seconds()), **({"dev_otp": code} if settings.DEMO_MODE else {})}


@router.post("/register")
def register(body: RegisterIn, db: Session = Depends(get_db)):
    _ensure_email_free(db, body.email)
    _consume_otp(db, body.phone, body.otp)
    user = User(
        name=body.name.strip(),
        email=body.email,
        phone=normalize_phone(body.phone),
        password_hash=hash_password(body.password),
        role="customer",
        gender=body.gender or None,
        dob=body.dob,
        city=body.city.strip(),
        pincode=body.pincode,
        avatar_url=body.avatar_url,
        preferred_services=body.preferred_services,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _session(user)


@router.post("/register-business")
def register_business(body: BusinessRegisterIn, db: Session = Depends(get_db)):
    _ensure_email_free(db, body.email)
    _consume_otp(db, body.phone, body.otp)
    user = User(
        name=body.business_name.strip(),
        email=body.email,
        phone=normalize_phone(body.phone),
        password_hash=hash_password(body.password),
        role="business",
        city=body.city.strip(),
        pincode=body.pincode,
    )
    business_type = body.business_type if body.business_type in TYPE_IMAGES else "Other"
    image = body.photo_url or TYPE_IMAGES[business_type]
    vendor = Vendor(
        owner=user,
        name=body.business_name.strip(),
        type=business_type,
        address=f"{body.pincode + ', ' if body.pincode else ''}{body.city.strip()}",
        city=body.city.strip(),
        image=image,
        images=[image],
        badge="New Addition",
        working_hours=DEFAULT_HOURS,
        socials={"instagram": "https://instagram.com", "facebook": "https://facebook.com", "twitter": "https://twitter.com"},
    )
    vendor.team.append(Staff(name=body.business_name.strip().split()[0] + " Team", role="Owner", image=image, categories=[]))
    starter_name, starter_category = TYPE_STARTER_SERVICE[business_type]
    vendor.team[0].categories = [starter_category]
    vendor.services.append(Service(name=starter_name, category=starter_category, duration_minutes=30, price=50))
    db.add_all([user, vendor])
    db.commit()
    db.refresh(user)
    return _session(user)


@router.post("/social")
def social_login(body: SocialAuthIn, db: Session = Depends(get_db)):
    """Placeholder for Google / Apple sign-in. A real build swaps this for the
    provider's OAuth flow; here it signs into a per-provider demo account."""
    if not settings.DEMO_MODE:
        raise HTTPException(501, f"{body.provider} sign-in is not configured on this server.")
    provider = re.sub(r"[^a-z]", "", body.provider.lower()) or "social"
    email = f"{provider}.user@salonassist.app"
    user = db.scalar(select(User).where(User.email == email))
    if not user:
        user = User(name=f"{body.provider} User", email=email, phone="+971500000000", password_hash=hash_password(secrets.token_urlsafe(16)), city="Dubai")
        db.add(user)
        db.commit()
        db.refresh(user)
    if body.role == "business" and user.role != "business":
        raise HTTPException(403, "No salon partner account is linked to this login. Please register your salon.")
    return _session(user)


@router.get("/me")
def me(user: User = Depends(current_user)):
    return user_dict(user)
