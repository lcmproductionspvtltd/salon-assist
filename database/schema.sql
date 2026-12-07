-- Salon Assist PostgreSQL schema.
-- The FastAPI app creates these tables automatically on first start
-- (SQLAlchemy models in backend/app/models.py). This file documents the
-- structure and can be run by hand:  psql "$DATABASE_URL" -f database/schema.sql

CREATE TABLE IF NOT EXISTS users (
    id                 SERIAL PRIMARY KEY,
    name               VARCHAR(120) NOT NULL,
    email              VARCHAR(255) NOT NULL UNIQUE,
    phone              VARCHAR(32)  NOT NULL,
    password_hash      VARCHAR(255) NOT NULL,           -- pbkdf2_sha256$iterations$salt$hash
    role               VARCHAR(16)  NOT NULL DEFAULT 'customer',  -- customer | business
    gender             VARCHAR(16),
    dob                DATE,
    city               VARCHAR(120),
    pincode            VARCHAR(20),
    avatar_url         TEXT,
    preferred_services JSON         NOT NULL DEFAULT '[]',
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS otp_codes (
    id         SERIAL PRIMARY KEY,
    phone      VARCHAR(32) NOT NULL,
    code       VARCHAR(6)  NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    attempts   INTEGER     NOT NULL DEFAULT 0,
    used       BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_otp_codes_phone ON otp_codes (phone);

CREATE TABLE IF NOT EXISTS vendors (
    id            SERIAL PRIMARY KEY,
    owner_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    name          VARCHAR(160) NOT NULL,
    type          VARCHAR(40)  NOT NULL,                 -- Salon | Spa | Automotive | Nails
    rating        DOUBLE PRECISION NOT NULL DEFAULT 0,   -- running average
    reviews_count INTEGER      NOT NULL DEFAULT 0,
    address       VARCHAR(255) NOT NULL,
    city          VARCHAR(120) NOT NULL DEFAULT 'Dubai',
    image         TEXT         NOT NULL,
    images        JSON         NOT NULL DEFAULT '[]',
    badge         VARCHAR(60)  NOT NULL DEFAULT 'New Addition',
    working_hours JSON         NOT NULL DEFAULT '{}',    -- {"Monday": "09:00 AM - 09:00 PM", "Sunday": "Closed"}
    socials       JSON         NOT NULL DEFAULT '{}',
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_vendors_name ON vendors (name);

CREATE TABLE IF NOT EXISTS staff (
    id         SERIAL PRIMARY KEY,
    vendor_id  INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    name       VARCHAR(120) NOT NULL,
    role       VARCHAR(120) NOT NULL,
    image      TEXT         NOT NULL,
    gender     VARCHAR(16),
    categories JSON         NOT NULL DEFAULT '[]'        -- service categories this person performs
);
CREATE INDEX IF NOT EXISTS ix_staff_vendor_id ON staff (vendor_id);

CREATE TABLE IF NOT EXISTS services (
    id               SERIAL PRIMARY KEY,
    vendor_id        INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    name             VARCHAR(160)   NOT NULL,
    category         VARCHAR(60)    NOT NULL,
    duration_minutes INTEGER        NOT NULL,
    price            NUMERIC(10, 2) NOT NULL,
    is_active        BOOLEAN        NOT NULL DEFAULT TRUE
);
CREATE INDEX IF NOT EXISTS ix_services_vendor_id ON services (vendor_id);
CREATE INDEX IF NOT EXISTS ix_services_category ON services (category);

CREATE TABLE IF NOT EXISTS reviews (
    id         SERIAL PRIMARY KEY,
    vendor_id  INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    author     VARCHAR(120) NOT NULL,
    rating     INTEGER      NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment    TEXT         NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_reviews_vendor_id ON reviews (vendor_id);

CREATE TABLE IF NOT EXISTS freelancers (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    role            VARCHAR(120) NOT NULL,
    category        VARCHAR(60),                         -- Hair Styling | Home Services | Auto Repair ...
    gender          VARCHAR(16)  NOT NULL,
    rating          DOUBLE PRECISION NOT NULL DEFAULT 5,
    service_place   VARCHAR(20)  NOT NULL,               -- Offline in | Offline Out | Online
    image           TEXT         NOT NULL,
    working_hours   JSON         NOT NULL DEFAULT '{}',
    payment_options VARCHAR(160) NOT NULL,
    bio             TEXT         NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_freelancers_category ON freelancers (category);

CREATE TABLE IF NOT EXISTS freelancer_services (
    id               SERIAL PRIMARY KEY,
    freelancer_id    INTEGER NOT NULL REFERENCES freelancers(id) ON DELETE CASCADE,
    name             VARCHAR(160)   NOT NULL,
    duration_minutes INTEGER        NOT NULL,
    price            NUMERIC(10, 2) NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_freelancer_services_freelancer_id ON freelancer_services (freelancer_id);

CREATE TABLE IF NOT EXISTS brands (
    id   SERIAL PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    logo TEXT         NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(160)   NOT NULL,
    category      VARCHAR(60)    NOT NULL,
    price         NUMERIC(10, 2) NOT NULL,
    rating        DOUBLE PRECISION NOT NULL DEFAULT 0,
    reviews_count INTEGER        NOT NULL DEFAULT 0,
    stock         INTEGER        NOT NULL DEFAULT 0,
    images        JSON           NOT NULL DEFAULT '[]',
    description   TEXT           NOT NULL,
    benefits      JSON           NOT NULL DEFAULT '[]'
);
CREATE INDEX IF NOT EXISTS ix_products_category ON products (category);

CREATE TABLE IF NOT EXISTS bookings (
    id             SERIAL PRIMARY KEY,
    code           VARCHAR(32) NOT NULL UNIQUE,          -- BK-8842
    user_id        INTEGER REFERENCES users(id) ON DELETE SET NULL,
    vendor_id      INTEGER REFERENCES vendors(id) ON DELETE CASCADE,
    freelancer_id  INTEGER REFERENCES freelancers(id) ON DELETE CASCADE,
    provider_name  VARCHAR(160)   NOT NULL,
    date           DATE           NOT NULL,
    start_time     TIME           NOT NULL,
    end_time       TIME           NOT NULL,
    staff_ids      JSON           NOT NULL DEFAULT '[]',
    total_price    NUMERIC(10, 2) NOT NULL,
    status         VARCHAR(20)    NOT NULL DEFAULT 'Confirmed',  -- Confirmed | Cancelled | Completed
    payment_method VARCHAR(20)    NOT NULL,
    payment_status VARCHAR(20)    NOT NULL,                      -- Paid | Pay at venue | Refunded
    card_last4     VARCHAR(4),
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_bookings_user_id ON bookings (user_id);
CREATE INDEX IF NOT EXISTS ix_bookings_vendor_id ON bookings (vendor_id);
CREATE INDEX IF NOT EXISTS ix_bookings_freelancer_id ON bookings (freelancer_id);
CREATE INDEX IF NOT EXISTS ix_bookings_date ON bookings (date);

CREATE TABLE IF NOT EXISTS booking_items (
    id               SERIAL PRIMARY KEY,
    booking_id       INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    service_name     VARCHAR(160)   NOT NULL,
    category         VARCHAR(60),
    duration_minutes INTEGER        NOT NULL,
    price            NUMERIC(10, 2) NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_booking_items_booking_id ON booking_items (booking_id);

CREATE TABLE IF NOT EXISTS cart_items (
    id                    SERIAL PRIMARY KEY,
    user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id            INTEGER REFERENCES products(id) ON DELETE CASCADE,
    freelancer_service_id INTEGER REFERENCES freelancer_services(id) ON DELETE CASCADE,
    title                 VARCHAR(255)   NOT NULL,
    image                 TEXT           NOT NULL,
    unit_price            NUMERIC(10, 2) NOT NULL,
    quantity              INTEGER        NOT NULL DEFAULT 1,
    created_at            TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_cart_items_user_id ON cart_items (user_id);

CREATE TABLE IF NOT EXISTS orders (
    id             SERIAL PRIMARY KEY,
    code           VARCHAR(32)    NOT NULL UNIQUE,
    user_id        INTEGER        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subtotal       NUMERIC(10, 2) NOT NULL,
    vat            NUMERIC(10, 2) NOT NULL,
    total          NUMERIC(10, 2) NOT NULL,
    payment_method VARCHAR(20)    NOT NULL,
    status         VARCHAR(20)    NOT NULL DEFAULT 'Order Placed',
    created_at     TIMESTAMPTZ    NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_orders_user_id ON orders (user_id);

CREATE TABLE IF NOT EXISTS order_items (
    id         SERIAL PRIMARY KEY,
    order_id   INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    title      VARCHAR(255)   NOT NULL,
    image      TEXT           NOT NULL,
    unit_price NUMERIC(10, 2) NOT NULL,
    quantity   INTEGER        NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_order_items_order_id ON order_items (order_id);

CREATE TABLE IF NOT EXISTS wishlist_items (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type  VARCHAR(16) NOT NULL,                     -- vendor | product | freelancer
    item_id    INTEGER     NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_wishlist_item UNIQUE (user_id, item_type, item_id)
);
CREATE INDEX IF NOT EXISTS ix_wishlist_items_user_id ON wishlist_items (user_id);
