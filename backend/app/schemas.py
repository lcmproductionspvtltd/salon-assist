"""Request bodies. Responses are plain dicts built in serializers.py."""
import re
import datetime as dt

from pydantic import BaseModel, Field, field_validator

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class _EmailMixin(BaseModel):
    @field_validator("email", check_fields=False)
    @classmethod
    def _email(cls, v: str) -> str:
        v = v.strip().lower()
        if not EMAIL_RE.match(v):
            raise ValueError("Please enter a valid email address.")
        return v


class LoginIn(_EmailMixin):
    email: str
    password: str
    role: str = "customer"


class OtpRequestIn(BaseModel):
    phone: str = Field(min_length=6, max_length=32)


class RegisterIn(_EmailMixin):
    name: str = Field(min_length=2, max_length=120)
    email: str
    phone: str = Field(min_length=6, max_length=32)
    password: str = Field(min_length=8, max_length=128)
    gender: str | None = None
    dob: dt.date | None = None
    city: str = Field(min_length=2, max_length=120)
    pincode: str | None = None
    avatar_url: str | None = None
    preferred_services: list[str] = []
    otp: str = Field(min_length=4, max_length=6)


class BusinessRegisterIn(_EmailMixin):
    business_name: str = Field(min_length=2, max_length=160)
    email: str
    phone: str = Field(min_length=6, max_length=32)
    password: str = Field(min_length=8, max_length=128)
    business_type: str = "Salon"
    city: str = Field(min_length=2, max_length=120)
    pincode: str | None = None
    photo_url: str | None = None
    otp: str = Field(min_length=4, max_length=6)


class SocialAuthIn(BaseModel):
    provider: str
    role: str = "customer"


class PaymentIn(BaseModel):
    method: str = "card"  # card | apple | cash
    card_number: str | None = None
    expiry: str | None = None
    cvv: str | None = None


class BookingIn(BaseModel):
    vendor_id: int | None = None
    freelancer_id: int | None = None
    service_ids: list[int] = Field(min_length=1)
    staff_ids: list[int] = []
    date: dt.date
    time: str  # "10:00 AM"
    payment: PaymentIn


class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=3, max_length=1000)


class CartAddIn(BaseModel):
    product_id: int | None = None
    freelancer_service_id: int | None = None
    quantity: int = Field(default=1, ge=1, le=20)


class CartQtyIn(BaseModel):
    quantity: int = Field(ge=1, le=20)


class CheckoutIn(BaseModel):
    payment: PaymentIn


class WishlistIn(BaseModel):
    item_type: str  # vendor | product | freelancer
    item_id: int


class ServiceIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    category: str
    duration_minutes: int = Field(ge=5, le=600)
    price: float = Field(gt=0, le=100000)


class TryOnIn(BaseModel):
    category: str = "Hair Style"
    image_base64: str | None = None  # data URL or raw base64 of the customer's photo
