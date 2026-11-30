"""Starter data: the same salons, masters, products and brands as the original
design, plus two demo accounts and some booking history so the partner
dashboard has real numbers to show.

Runs automatically on first start when the vendors table is empty.
Run by hand with:  python -m app.seed
"""
import random
import re
from datetime import date, time, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, ensure_schema
from .models import (
    Booking, BookingItem, Brand, CartItem, Freelancer, FreelancerService, OrderItem, Product, Review, Service, Staff, User,
    Vendor, WishlistItem,
)
from .security import hash_password
from .services.hours import hours_for, now_local

# Photos live in the frontend's public/images folder and are served by the website
# itself. Three originals no longer exist upstream, so they map to local stand-ins.
MISSING = {
    "photo-1512496015851-a1c8ce8b1086": "/images/photo-1604654894610-df63bc536371.jpg",
    "photo-1632345031435-8727f6c97d34": "/images/photo-1604654894610-df63bc536371.jpg",
    "photo-1607860108855-64b2dc796713": "/images/auto-detailing.svg",
}
SOCIALS = {"instagram": "https://instagram.com", "facebook": "https://facebook.com", "twitter": "https://twitter.com"}


def img(photo: str, w: int = 800) -> str:  # w kept for call-site readability
    return MISSING.get(photo, f"/images/{photo}.jpg")


def week(mon_thu: str, fri_sat: str, sun: str = "Closed") -> dict:
    days = {d: mon_thu for d in ["Monday", "Tuesday", "Wednesday", "Thursday"]}
    days.update({"Friday": fri_sat, "Saturday": fri_sat, "Sunday": sun})
    return days


VENDORS = [
    dict(
        name="Luxe & Glow Studio", type="Salon", rating=4.9, reviews_count=128, address="42 Market Street, Downtown",
        image=img("photo-1560066984-138dadb4c035"), badge="Verified Top Vendor",
        images=[img("photo-1560066984-138dadb4c035"), img("photo-1522337660859-02fbefca4702"), img("photo-1521590832167-7bcbfaa6381f")],
        hours=week("09:00 AM - 09:00 PM", "10:00 AM - 10:00 PM"),
        team=[
            ("Jessica Miller", "Master Stylist", "photo-1580489944761-15a19d654956", "Female", ["Hair Styling", "Nails & Beauty"]),
            ("David Vance", "Senior Barber", "photo-1507003211169-0a1dd7228f2d", "Male", ["Hair Styling"]),
            ("Chloe Bennett", "Colorist & Skincare", "photo-1573496359142-b8d87734a5a2", "Female", ["Hair Styling", "Skincare"]),
        ],
        reviews=[
            ("Samantha W.", 5, 2, "Absolute best haircut and blowdry I've ever had! Jessica is a genius."),
            ("Michael B.", 5, 7, "Super clean studio, friendly staff, and easy booking."),
        ],
        services=[
            ("Signature Haircut & Blowdry", "Hair Styling", 45, 55),
            ("Balayage Color & Treatment", "Hair Styling", 120, 160),
            ("Luxury Facial Glow", "Skincare", 60, 85),
            ("Gel Manicure & Pedicure", "Nails & Beauty", 75, 70),
        ],
    ),
    dict(
        name="Serenity Spa & Wellness", type="Spa", rating=4.8, reviews_count=94, address="109 Grand Avenue, Uptown",
        image=img("photo-1540555700478-4be289fbecef"), badge="Popular Relaxation",
        images=[img("photo-1540555700478-4be289fbecef"), img("photo-1560066984-138dadb4c035")],
        hours=week("10:00 AM - 08:00 PM", "10:00 AM - 09:00 PM", "11:00 AM - 06:00 PM"),
        team=[
            ("Elena Rostova", "Lead Massage Therapist", "photo-1544005313-94ddf0286df2", "Female", ["Spa & Massage"]),
            ("Marcus Thorne", "Ayurveda Specialist", "photo-1500648767791-00dcc994a43e", "Male", ["Spa & Massage"]),
        ],
        reviews=[("Rachel K.", 5, 1, "The aromatherapy massage completely melted away my stress.")],
        services=[
            ("Aromatherapy Full Body Massage", "Spa & Massage", 90, 120),
            ("Deep Tissue Muscle Relief", "Spa & Massage", 60, 95),
            ("Herbal Body Scrub & Wrap", "Spa & Massage", 75, 110),
        ],
    ),
    dict(
        name="Elite Auto Spa & Detailing", type="Automotive", rating=4.7, reviews_count=210, address="88 Expressway Blvd, Sector 4",
        image=img("photo-1607860108855-64b2dc796713"), badge="Top Car Care", images=[img("photo-1607860108855-64b2dc796713")],
        hours=week("08:00 AM - 07:00 PM", "08:00 AM - 07:00 PM"),
        team=[("Tom Hardy", "Lead Detailer", "photo-1472099645785-5658abf4ff4e", "Male", ["Car Care"])],
        reviews=[("Kevin L.", 5, 3, "My car looks brand new after the ceramic coating!")],
        services=[
            ("Complete Foam Wash & Wax", "Car Care", 60, 45),
            ("Interior Deep Vacuum & Steam", "Car Care", 90, 90),
            ("Ceramic Paint Protection", "Car Care", 180, 299),
        ],
    ),
    dict(
        name="Vogue Hair & Makeup Lounge", type="Salon", rating=4.9, reviews_count=76, address="15 Fashion Street, City Center",
        image=img("photo-1521590832167-7bcbfaa6381f"), badge="Trending", images=[img("photo-1521590832167-7bcbfaa6381f")],
        hours=week("09:00 AM - 08:00 PM", "09:00 AM - 09:00 PM"),
        team=[("Sophie", "Bridal Stylist", "photo-1534528741775-53994a69daeb", "Female", ["Hair Styling"])],
        reviews=[("Anna S.", 5, 5, "Phenomenal bridal makeup!")],
        services=[
            ("Bridal Makeup & Hair Updo", "Hair Styling", 120, 200),
            ("Men's Classic Cut & Beard Trim", "Hair Styling", 35, 35),
        ],
    ),
    dict(
        name="Aura Glow & Brow Bar", type="Salon", rating=4.9, reviews_count=42, address="56 Blossom Avenue",
        image=img("photo-1562322140-8baeececf3df"), badge="New Addition", images=[img("photo-1562322140-8baeececf3df")],
        hours=week("10:00 AM - 07:00 PM", "10:00 AM - 08:00 PM"),
        team=[("Zoe", "Brow Specialist", "photo-1517841905240-472988babdf9", "Female", ["Skincare", "Nails & Beauty"])],
        reviews=[("Claire P.", 5, 1, "Best brows in town.")],
        services=[("HD Brow Sculpt & Tint", "Nails & Beauty", 30, 40), ("Express Glow Facial", "Skincare", 45, 65)],
    ),
    dict(
        name="Velvet Touch Nail Spa", type="Salon", rating=4.8, reviews_count=55, address="12 Harbor View",
        image=img("photo-1604654894610-df63bc536371"), badge="New Addition", images=[img("photo-1604654894610-df63bc536371")],
        hours=week("09:00 AM - 07:00 PM", "09:00 AM - 08:00 PM"),
        team=[("Mia", "Nail Artist", "photo-1524504388940-b1c1722653e1", "Female", ["Nails & Beauty"])],
        reviews=[("Jessica T.", 5, 4, "Stunning gel nails!")],
        services=[("Luxury Gel Extensions", "Nails & Beauty", 90, 85)],
    ),
]

FREELANCERS = [
    dict(name="Amelia", role="Housekeeper", gender="Female", rating=5, place="Offline Out", photo="photo-1573496359142-b8d87734a5a2",
         hours=week("08:00 AM - 06:00 PM", "08:00 AM - 06:00 PM"), pay="Cash, Credit Card, Apple Pay",
         bio="Independent professional cleaner with 7+ years of experience in residential and commercial sanitation.",
         services=[("Full Residence Deep Clean", 180, 150), ("Kitchen & Bath Sanitization", 90, 90)]),
    dict(name="Cavin", role="House Cleaner", gender="Male", rating=4.9, place="Offline Out", photo="photo-1507003211169-0a1dd7228f2d",
         hours=week("09:00 AM - 07:00 PM", "09:00 AM - 07:00 PM", "09:00 AM - 07:00 PM"), pay="Cash, Bank Transfer, Online",
         bio="Freelance home maintenance and deep cleaning expert dedicated to pristine results.",
         services=[("Deep Home Sanitation", 240, 250), ("Carpet & Upholstery Steam Clean", 120, 180)]),
    dict(name="Sophia", role="Master Hair Colorist", gender="Female", rating=5, place="Offline in", photo="photo-1580489944761-15a19d654956",
         hours={"Monday": "Closed", **{d: "10:00 AM - 08:00 PM" for d in ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]}, "Sunday": "Closed"},
         pay="Credit Card, Cash, Online",
         bio="Freelance color specialist bringing bespoke hair treatments and modern styling directly to clients.",
         services=[("Bespoke Balayage & Cut", 120, 180), ("Keratin Smooth Treatment", 90, 140)]),
    dict(name="Liam", role="Senior Barber", gender="Male", rating=4.8, place="Online", photo="photo-1500648767791-00dcc994a43e",
         hours=week("09:00 AM - 09:00 PM", "09:00 AM - 09:00 PM"), pay="Apple Pay, Credit Card, Cash",
         bio="Expert freelance grooming artist specializing in precision cuts, beard styling, and consults.",
         services=[("Precision Fade & Beard Sculpt", 45, 120)]),
]

BRANDS = [
    ("BMW", "photo-1556189250-72ba954cfc2b"),
    ("Brand007jj", "photo-1535713875002-d1d0cf377fde"),
    ("L'Oréal", "photo-1522337660859-02fbefca4702"),
    ("OPI", "photo-1512496015851-a1c8ce8b1086"),
    ("Dermalogica", "photo-1540555700478-4be289fbecef"),
]

PRODUCTS = [
    dict(name="Professional Keratin Smooth Shampoo", category="Hair Care", price=120, rating=4.9, reviews=142, stock=40,
         images=["photo-1535585209827-a15fcdbc4c2d", "photo-1522337660859-02fbefca4702", "photo-1560066984-138dadb4c035"],
         description="Infused with botanical keratin and amino acids for salon-grade frizz control and luminous shine.",
         benefits=["Restores moisture balance", "Frizz control for 72 hours", "Safe for color-treated hair"]),
    dict(name="Hydrating Hyaluronic Facial Serum", category="Skincare", price=180, rating=4.8, reviews=98, stock=25,
         images=["photo-1620916566398-39f1143ab7be", "photo-1540555700478-4be289fbecef"],
         description="Deeply penetrating multi-molecular hyaluronic acid serum for plump, dewy, and youthful skin.",
         benefits=["Intense 24h hydration", "Reduces fine lines", "Non-comedogenic formula"]),
    dict(name="Titanium Pro Hair Styling Iron", category="Styling Tools", price=420, rating=4.9, reviews=230, stock=0,
         images=["photo-1522337360788-8b13dee7a37e", "photo-1521590832167-7bcbfaa6381f"],
         description="Advanced floating titanium plates with digital temperature control up to 450°F for effortless styling.",
         benefits=["Instant heat up in 15s", "Even heat distribution", "Auto shut-off safety feature"]),
    dict(name="Luxury Gel Nail Polish Kit", category="Nails", price=165, rating=4.7, reviews=64, stock=18,
         images=["photo-1632345031435-8727f6c97d34", "photo-1512496015851-a1c8ce8b1086"],
         description="Chip-resistant professional gel polish set featuring 6 timeless shades and ultra-glossy top coat.",
         benefits=["Up to 21 days wear", "LED/UV curing", "Easy soak-off removal"]),
]


_REMOTE_PHOTO = re.compile(r"https://images\.unsplash\.com/(photo-[0-9a-f]+-[0-9a-f]+)[^\s\"']*")


def _localize(value):
    """Rewrite any old remote photo URL (string or list) to its self-hosted path."""
    if isinstance(value, str):
        return _REMOTE_PHOTO.sub(lambda m: img(m.group(1)), value)
    if isinstance(value, list):
        return [_localize(v) for v in value]
    return value


def localize_images(db: Session) -> None:
    """One-off upgrade for databases seeded before photos were self-hosted. Idempotent."""
    targets = [
        (Vendor, ["image", "images"]), (Staff, ["image"]), (Freelancer, ["image"]), (Brand, ["logo"]),
        (Product, ["images"]), (CartItem, ["image"]), (OrderItem, ["image"]),
    ]
    changed = False
    for model, fields in targets:
        for row in db.scalars(select(model)):
            for field in fields:
                old = getattr(row, field)
                new = _localize(old)
                if new != old:
                    setattr(row, field, new)
                    changed = True
    if changed:
        db.commit()


def _add_minutes(t: time, minutes: int) -> time:
    from datetime import datetime
    return (datetime.combine(date.min, t) + timedelta(minutes=minutes)).time()


def _booking_history(db: Session, vendor: Vendor, rng: random.Random, customer: User) -> None:
    """~90 days of past appointments so revenue and trend numbers are meaningful."""
    today = now_local().date()
    counter = 1000
    for back in range(90, 0, -1):
        day = today - timedelta(days=back)
        window = hours_for(vendor.working_hours, day)
        if not window:
            continue
        for _ in range(rng.choice([0, 1, 1, 2, 2, 3])):
            svc = rng.choice(vendor.services)
            start = _add_minutes(window[0], 30 * rng.randint(0, 14))
            counter += 1
            db.add(Booking(
                code=f"BK-H{counter}", user_id=None, vendor_id=vendor.id, provider_name=vendor.name, date=day,
                start_time=start, end_time=_add_minutes(start, svc.duration_minutes), staff_ids=[rng.choice(vendor.team).id],
                total_price=svc.price, status="Completed", payment_method=rng.choice(["CREDIT CARD", "APPLE PAY", "CASH"]),
                payment_status="Paid",
                items=[BookingItem(service_name=svc.name, category=svc.category, duration_minutes=svc.duration_minutes, price=svc.price)],
            ))

    # Alex's upcoming appointment (the "BK-8842" card from the original design).
    day = today + timedelta(days=3)
    while not hours_for(vendor.working_hours, day):
        day += timedelta(days=1)
    svc = vendor.services[0]
    db.add(Booking(
        code="BK-8842", user_id=customer.id, vendor_id=vendor.id, provider_name=vendor.name, date=day,
        start_time=time(10, 0), end_time=_add_minutes(time(10, 0), svc.duration_minutes), staff_ids=[vendor.team[0].id],
        total_price=svc.price, status="Confirmed", payment_method="CREDIT CARD", payment_status="Paid", card_last4="8932",
        items=[BookingItem(service_name=svc.name, category=svc.category, duration_minutes=svc.duration_minutes, price=svc.price)],
    ))


def seed(db: Session) -> None:
    if db.scalar(select(Vendor.id).limit(1)):
        return
    rng = random.Random(42)

    alex = User(name="Alex Johnson", email="name@example.com", phone="+971501234567", password_hash=hash_password("password123"),
                role="customer", city="Dubai", gender="Male", preferred_services=["Hair Styling", "Skincare"])
    partner = User(name="Luxe & Glow Studio", email="partner@luxeglow.com", phone="+971507654321",
                   password_hash=hash_password("partner123"), role="business", city="Dubai")
    db.add_all([alex, partner])

    vendors = []
    for i, data in enumerate(VENDORS):
        v = Vendor(
            owner=partner if i == 0 else None, name=data["name"], type=data["type"], rating=data["rating"],
            reviews_count=data["reviews_count"], address=data["address"], city="Dubai", image=data["image"],
            images=data["images"], badge=data["badge"], working_hours=data["hours"], socials=SOCIALS,
        )
        v.team = [Staff(name=n, role=r, image=img(p, 400), gender=g, categories=c) for n, r, p, g, c in data["team"]]
        v.services = [Service(name=n, category=c, duration_minutes=d, price=p) for n, c, d, p in data["services"]]
        v.reviews = [
            Review(author=a, rating=r, comment=c, created_at=now_local() - timedelta(days=ago)) for a, r, ago, c in data["reviews"]
        ]
        vendors.append(v)
    db.add_all(vendors)

    for data in FREELANCERS:
        f = Freelancer(
            name=data["name"], role=data["role"], gender=data["gender"], rating=data["rating"], service_place=data["place"],
            image=img(data["photo"]), working_hours=data["hours"], payment_options=data["pay"], bio=data["bio"],
        )
        f.services = [FreelancerService(name=n, duration_minutes=d, price=p) for n, d, p in data["services"]]
        db.add(f)

    db.add_all([Brand(name=n, logo=img(p, 200)) for n, p in BRANDS])
    db.add_all([
        Product(name=p["name"], category=p["category"], price=p["price"], rating=p["rating"], reviews_count=p["reviews"],
                stock=p["stock"], images=[img(x) for x in p["images"]], description=p["description"], benefits=p["benefits"])
        for p in PRODUCTS
    ])
    db.flush()

    _booking_history(db, vendors[0], rng, alex)
    db.add_all([WishlistItem(user_id=alex.id, item_type="vendor", item_id=vendors[0].id),
                WishlistItem(user_id=alex.id, item_type="vendor", item_id=vendors[1].id)])
    db.commit()


if __name__ == "__main__":
    ensure_schema()
    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        seed(session)
    print("Database seeded.")
