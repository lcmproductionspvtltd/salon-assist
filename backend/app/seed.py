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
        image=img("photo-1487754180451-c456f719a1fc"), badge="Top Car Care",
        images=[img("photo-1487754180451-c456f719a1fc"), img("photo-1530046339160-ce3e530c7d2f"), img("photo-1619642751034-765dfdf7c58e")],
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
    dict(
        name="PetPals Grooming Studio", type="Pet Grooming", rating=4.8, reviews_count=63, address="7 Palm Park Road, Jumeirah",
        image=img("photo-1516734212186-a967f81ad0d7"), badge="New Addition",
        images=[img("photo-1516734212186-a967f81ad0d7"), img("photo-1548199973-03cce0bbc87b"), img("photo-1583337130417-3346a1be7dee")],
        hours=week("09:00 AM - 07:00 PM", "09:00 AM - 08:00 PM", "10:00 AM - 04:00 PM"),
        team=[
            ("Nadia", "Senior Pet Groomer", "photo-1544005313-94ddf0286df2", "Female", ["Pet Grooming"]),
            ("Karim", "Pet Stylist", "photo-1535713875002-d1d0cf377fde", "Male", ["Pet Grooming"]),
        ],
        reviews=[("Laura M.", 5, 2, "My golden retriever came back fluffy and happy. Gentle, patient team!")],
        services=[
            ("Full Groom: Bath, Cut & Blow-dry", "Pet Grooming", 90, 150),
            ("Puppy Spa & Nail Trim", "Pet Grooming", 45, 70),
            ("De-shedding Treatment", "Pet Grooming", 60, 110),
        ],
    ),    # ---- Service companies (not freelancers): plumbing, electrical, AC, cleaning, garage, carpentry
    dict(
        name="AquaFix Plumbing Co.", type="Home Services", rating=4.8, reviews_count=187, address="21 Industrial Area 3, Al Quoz",
        image=img("photo-1585704032915-c3400ca199e7"), badge="Verified Company",
        images=[img("photo-1585704032915-c3400ca199e7"), img("photo-1607472586893-edb57bdc0e39")],
        hours=week("07:00 AM - 10:00 PM", "07:00 AM - 10:00 PM", "08:00 AM - 08:00 PM"),
        team=[
            ("Hassan Ali", "Master Plumber", "photo-1472099645785-5658abf4ff4e", "Male", ["Home Services"]),
            ("Joseph Mendes", "Plumbing Technician", "photo-1535713875002-d1d0cf377fde", "Male", ["Home Services"]),
            ("Vikram Rao", "Drainage Specialist", "photo-1500648767791-00dcc994a43e", "Male", ["Home Services"]),
        ],
        reviews=[("Fatima R.", 5, 1, "Burst pipe fixed within the hour. Clean, polite and fairly priced."),
                 ("Tom W.", 5, 9, "Booked a 7 AM slot online, the plumber arrived on time.")],
        services=[
            ("Emergency Plumber Call-out", "Home Services", 60, 150),
            ("Leak Detection & Repair", "Home Services", 90, 220),
            ("Water Heater Installation", "Home Services", 120, 350),
            ("Drain & Sewer Cleaning", "Home Services", 90, 240),
        ],
    ),
    dict(
        name="BrightSpark Electrical Services", type="Home Services", rating=4.7, reviews_count=142, address="8 Tech Park Road, Dubai Investments Park",
        image=img("photo-1621905252507-b35492cc74b4"), badge="New Addition",
        images=[img("photo-1621905252507-b35492cc74b4"), img("photo-1621905251918-48416bd8575a")],
        hours=week("08:00 AM - 08:00 PM", "08:00 AM - 06:00 PM"),
        team=[
            ("Samuel Okafor", "Licensed Electrician", "photo-1507003211169-0a1dd7228f2d", "Male", ["Home Services"]),
            ("Leena Thomas", "Electrical Engineer", "photo-1573496359142-b8d87734a5a2", "Female", ["Home Services"]),
        ],
        reviews=[("Ahmed K.", 5, 3, "Found the fault that two others missed. Very professional.")],
        services=[
            ("Electrician Visit & Fault Finding", "Home Services", 60, 130),
            ("Rewiring (per room)", "Home Services", 180, 450),
            ("Smart Lighting Installation", "Home Services", 90, 260),
        ],
    ),
    dict(
        name="CoolBreeze AC & Appliance Care", type="Home Services", rating=4.6, reviews_count=233, address="44 Al Khail Road, Business Bay",
        image=img("photo-1581092160562-40aa08e78837"), badge="Same-day Service",
        images=[img("photo-1581092160562-40aa08e78837"), img("photo-1581244277943-fe4a9c777189")],
        hours=week("08:00 AM - 11:00 PM", "08:00 AM - 11:00 PM", "09:00 AM - 09:00 PM"),
        team=[
            ("Rahul Menon", "AC Technician", "photo-1535713875002-d1d0cf377fde", "Male", ["Home Services"]),
            ("Carlos Diaz", "Appliance Technician", "photo-1472099645785-5658abf4ff4e", "Male", ["Home Services"]),
        ],
        reviews=[("Priya S.", 5, 2, "AC blowing cold again the same evening. Great service.")],
        services=[
            ("AC Technician Visit", "Home Services", 60, 120),
            ("Split AC Deep Cleaning", "Home Services", 90, 180),
            ("AC Gas Refill", "Home Services", 60, 220),
            ("Refrigerator & Washer Repair", "Home Services", 90, 190),
        ],
    ),
    dict(
        name="Sparkle Home Cleaning Co.", type="Home Services", rating=4.9, reviews_count=311, address="3 Marina Walk, Dubai Marina",
        image=img("photo-1581578731548-c64695cc6952"), badge="New Addition",
        images=[img("photo-1581578731548-c64695cc6952")],
        hours=week("07:00 AM - 09:00 PM", "07:00 AM - 09:00 PM", "08:00 AM - 06:00 PM"),
        team=[
            ("Grace Wanjiru", "Cleaning Supervisor", "photo-1544005313-94ddf0286df2", "Female", ["Home Services"]),
            ("Maria Santos", "Home Cleaner", "photo-1524504388940-b1c1722653e1", "Female", ["Home Services"]),
            ("Aisha Noor", "Home Cleaner", "photo-1534528741775-53994a69daeb", "Female", ["Home Services"]),
        ],
        reviews=[("Daniel P.", 5, 4, "Spotless apartment before our move-out inspection.")],
        services=[
            ("Home Deep Cleaning (2 Bedroom)", "Home Services", 240, 380),
            ("Hourly Cleaner Booking", "Home Services", 60, 45),
            ("Sofa & Carpet Shampoo", "Home Services", 120, 220),
        ],
    ),
    dict(
        name="Precision Auto Garage", type="Automotive", rating=4.8, reviews_count=176, address="12 Garage Street, Al Quoz Industrial",
        image=img("photo-1530046339160-ce3e530c7d2f"), badge="Top Garage",
        images=[img("photo-1530046339160-ce3e530c7d2f"), img("photo-1619642751034-765dfdf7c58e"), img("photo-1487754180451-c456f719a1fc")],
        hours=week("08:00 AM - 08:00 PM", "08:00 AM - 06:00 PM"),
        team=[
            ("Steve Morgan", "Chief Mechanic", "photo-1472099645785-5658abf4ff4e", "Male", ["Car Care"]),
            ("Imran Shah", "Auto Electrician", "photo-1500648767791-00dcc994a43e", "Male", ["Car Care"]),
        ],
        reviews=[("Nikhil J.", 5, 6, "Honest diagnosis, no upselling. Car runs perfectly.")],
        services=[
            ("Mechanic Inspection & Diagnostics", "Car Care", 60, 120),
            ("Full Car Service", "Car Care", 180, 420),
            ("Brake Pads Replacement", "Car Care", 90, 260),
            ("Car AC Regas", "Car Care", 60, 180),
        ],
    ),
    dict(
        name="HandyPro Carpentry & Repairs", type="Home Services", rating=4.7, reviews_count=98, address="19 Workshop Lane, Ras Al Khor",
        image=img("photo-1504148455328-c376907d081c"), badge="New Addition",
        images=[img("photo-1504148455328-c376907d081c"), img("photo-1503387762-592deb58ef4e"), img("photo-1558618666-fcd25c85cd64")],
        hours=week("08:00 AM - 07:00 PM", "08:00 AM - 05:00 PM"),
        team=[
            ("Peter Novak", "Master Carpenter", "photo-1507003211169-0a1dd7228f2d", "Male", ["Home Services"]),
            ("Ali Rezaei", "Handyman", "photo-1535713875002-d1d0cf377fde", "Male", ["Home Services"]),
        ],
        reviews=[("Sara L.", 5, 5, "Built-in wardrobe fitted perfectly. Tidy workers.")],
        services=[
            ("Carpenter Visit", "Home Services", 60, 110),
            ("Furniture Assembly & Repair", "Home Services", 120, 200),
            ("Kitchen Cabinet Fitting", "Home Services", 240, 650),
        ],
    ),
]

FREELANCERS = [
    dict(name="Amelia", role="Housekeeper", category="Home Services", gender="Female", rating=5, place="Offline Out", photo="photo-1573496359142-b8d87734a5a2",
         hours=week("08:00 AM - 06:00 PM", "08:00 AM - 06:00 PM"), pay="Cash, Credit Card, Apple Pay",
         bio="Independent professional cleaner with 7+ years of experience in residential and commercial sanitation.",
         services=[("Full Residence Deep Clean", 180, 150), ("Kitchen & Bath Sanitization", 90, 90)]),
    dict(name="Cavin", role="House Cleaner", category="Home Services", gender="Male", rating=4.9, place="Offline Out", photo="photo-1507003211169-0a1dd7228f2d",
         hours=week("09:00 AM - 07:00 PM", "09:00 AM - 07:00 PM", "09:00 AM - 07:00 PM"), pay="Cash, Bank Transfer, Online",
         bio="Freelance home maintenance and deep cleaning expert dedicated to pristine results.",
         services=[("Deep Home Sanitation", 240, 250), ("Carpet & Upholstery Steam Clean", 120, 180)]),
    dict(name="Sophia", role="Master Hair Colorist", category="Hair Styling", gender="Female", rating=5, place="Offline in", photo="photo-1580489944761-15a19d654956",
         hours={"Monday": "Closed", **{d: "10:00 AM - 08:00 PM" for d in ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]}, "Sunday": "Closed"},
         pay="Credit Card, Cash, Online",
         bio="Freelance color specialist bringing bespoke hair treatments and modern styling directly to clients.",
         services=[("Bespoke Balayage & Cut", 120, 180), ("Keratin Smooth Treatment", 90, 140)]),
    dict(name="Liam", role="Senior Barber", category="Hair Styling", gender="Male", rating=4.8, place="Online", photo="photo-1500648767791-00dcc994a43e",
         hours=week("09:00 AM - 09:00 PM", "09:00 AM - 09:00 PM"), pay="Apple Pay, Credit Card, Cash",
         bio="Expert freelance grooming artist specializing in precision cuts, beard styling, and consults.",
         services=[("Precision Fade & Beard Sculpt", 45, 120)]),
    dict(name="Ravi", role="Licensed Plumber", category="Home Services", gender="Male", rating=4.9, place="Offline Out",
         photo="photo-1607472586893-edb57bdc0e39", hours=week("08:00 AM - 08:00 PM", "08:00 AM - 06:00 PM"),
         pay="Cash, Credit Card, Online",
         bio="Fixes leaks, blockages and bathroom fittings the same day. 10 years of residential plumbing.",
         services=[("Leak & Pipe Repair", 60, 120), ("Drain Unblocking", 45, 95), ("Bathroom Fitting Installation", 120, 260)]),
    dict(name="Omar", role="Certified Electrician", category="Home Services", gender="Male", rating=4.8, place="Offline Out",
         photo="photo-1621905251189-08b45d6a269e", hours=week("08:00 AM - 07:00 PM", "09:00 AM - 05:00 PM"),
         pay="Cash, Apple Pay, Credit Card",
         bio="Safe, certified electrical work: wiring faults, sockets, lighting and fan installation.",
         services=[("Wiring & Socket Repair", 60, 110), ("Light & Fan Installation", 45, 90), ("Full Home Safety Check", 90, 180)]),
    dict(name="Arjun", role="AC & Appliance Technician", category="Home Services", gender="Male", rating=4.7, place="Offline Out",
         photo="photo-1581244277943-fe4a9c777189", hours=week("08:00 AM - 09:00 PM", "08:00 AM - 09:00 PM", "10:00 AM - 06:00 PM"),
         pay="Cash, Credit Card",
         bio="AC servicing, gas top-ups and appliance repairs. Beat the heat with a same-day visit.",
         services=[("AC Deep Service", 90, 150), ("AC Gas Top-up & Leak Fix", 60, 180), ("Washing Machine Repair", 60, 130)]),
    dict(name="Mike", role="Mobile Auto Mechanic", category="Auto Repair", gender="Male", rating=4.9, place="Offline Out",
         photo="photo-1619642751034-765dfdf7c58e", hours=week("07:00 AM - 07:00 PM", "08:00 AM - 06:00 PM"),
         pay="Cash, Credit Card, Online",
         bio="Doorstep car servicing and diagnostics: oil change, batteries, brakes, without a trip to the garage.",
         services=[("Doorstep Oil & Filter Service", 60, 160), ("Battery Test & Replacement", 45, 90), ("Brake Inspection & Pads", 90, 220)]),
    dict(name="Daniel", role="Carpenter & Handyman", category="Home Services", gender="Male", rating=4.8, place="Offline Out",
         photo="photo-1558618666-fcd25c85cd64", hours=week("09:00 AM - 06:00 PM", "09:00 AM - 04:00 PM"),
         pay="Cash, Bank Transfer",
         bio="Furniture assembly, door and cabinet repairs, shelving and all the small jobs around the house.",
         services=[("Furniture Assembly", 60, 100), ("Door & Cabinet Repair", 90, 140), ("Shelf & TV Mounting", 60, 120)]),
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


def _build_vendor(data: dict, owner: User | None = None) -> Vendor:
    v = Vendor(
        owner=owner, name=data["name"], type=data["type"], rating=data["rating"],
        reviews_count=data["reviews_count"], address=data["address"], city="Dubai", image=data["image"],
        images=data["images"], badge=data["badge"], working_hours=data["hours"], socials=SOCIALS,
    )
    v.team = [Staff(name=n, role=r, image=img(p, 400), gender=g, categories=c) for n, r, p, g, c in data["team"]]
    v.services = [Service(name=n, category=c, duration_minutes=d, price=p) for n, c, d, p in data["services"]]
    v.reviews = [
        Review(author=a, rating=r, comment=c, created_at=now_local() - timedelta(days=ago)) for a, r, ago, c in data["reviews"]
    ]
    return v


def _build_freelancer(data: dict) -> Freelancer:
    f = Freelancer(
        name=data["name"], role=data["role"], category=data["category"], gender=data["gender"], rating=data["rating"],
        service_place=data["place"], image=img(data["photo"]), working_hours=data["hours"], payment_options=data["pay"],
        bio=data["bio"],
    )
    f.services = [FreelancerService(name=n, duration_minutes=d, price=p) for n, d, p in data["services"]]
    return f


def upgrade_catalog(db: Session) -> None:
    """Bring an existing database up to the current demo catalog. Idempotent:
    adds missing businesses/masters by name, fills master categories and swaps
    the old car illustration for real photos. Never deletes anything."""
    if not db.scalar(select(Vendor.id).limit(1)):
        return  # empty database: seed() handles everything
    changed = False
    by_name = {v.name: v for v in db.scalars(select(Vendor))}
    for data in VENDORS:
        if data["name"] not in by_name:
            db.add(_build_vendor(data))
            changed = True
        elif by_name[data["name"]].image.endswith("auto-detailing.svg"):
            by_name[data["name"]].image, by_name[data["name"]].images = data["image"], data["images"]
            changed = True
    masters = {f.name: f for f in db.scalars(select(Freelancer))}
    for data in FREELANCERS:
        existing = masters.get(data["name"])
        if not existing:
            db.add(_build_freelancer(data))
            changed = True
        elif not existing.category:
            existing.category = data["category"]
            changed = True
    if changed:
        db.commit()


def seed(db: Session) -> None:
    if db.scalar(select(Vendor.id).limit(1)):
        return
    rng = random.Random(42)

    alex = User(name="Alex Johnson", email="name@example.com", phone="+971501234567", password_hash=hash_password("password123"),
                role="customer", city="Dubai", gender="Male", preferred_services=["Hair Styling", "Skincare"])
    partner = User(name="Luxe & Glow Studio", email="partner@luxeglow.com", phone="+971507654321",
                   password_hash=hash_password("partner123"), role="business", city="Dubai")
    db.add_all([alex, partner])

    vendors = [_build_vendor(data, owner=partner if i == 0 else None) for i, data in enumerate(VENDORS)]
    db.add_all(vendors)
    db.add_all([_build_freelancer(data) for data in FREELANCERS])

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
