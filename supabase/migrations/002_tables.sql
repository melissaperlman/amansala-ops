-- Core tables for Amansala Ops

-- 1. Groups
CREATE TABLE groups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug        TEXT UNIQUE NOT NULL,
  label       TEXT,
  short_name  TEXT,
  color       TEXT,
  pax         INT,
  arrival_date   DATE,
  departure_date DATE,
  is_archived BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

-- 2. Bookings
CREATE TABLE bookings (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id   INT,
  group_id    UUID REFERENCES groups(id) ON DELETE SET NULL,
  date        DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  title       TEXT,
  subtitle    TEXT,
  teacher     TEXT,
  room        TEXT,
  pax         INT,
  notes       TEXT,
  status      booking_status,
  category    booking_category NOT NULL,
  is_optional BOOLEAN DEFAULT FALSE,
  price       TEXT,
  cost_pp     DECIMAL(10,2),
  price_pp    DECIMAL(10,2),
  location    TEXT,
  updated_by  UUID REFERENCES auth.users(id),
  updated_at  TIMESTAMPTZ DEFAULT now(),
  version     INT DEFAULT 1
);

-- 3. Tour details
CREATE TABLE tour_details (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      UUID UNIQUE NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  guide           TEXT,
  transport_type  TEXT,
  vehicle         TEXT,
  driver          TEXT,
  extra_notes     TEXT
);

-- 4. Tour signups
CREATE TABLE tour_signups (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id  UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  signups     INT,
  UNIQUE (booking_id, group_id)
);

-- 5. Dietary profiles
CREATE TABLE dietary_profiles (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id        UUID UNIQUE NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  vegans          INT DEFAULT 0,
  vegetarians     INT DEFAULT 0,
  gluten_free     INT DEFAULT 0,
  allergies_text  TEXT
);

-- 6. Transport arrivals
CREATE TABLE transport_arrivals (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  first_name  TEXT,
  last_name   TEXT,
  room        TEXT,
  flight      TEXT,
  date        DATE,
  time        TIME,
  airport     TEXT,
  coordinator TEXT,
  driver      TEXT,
  rate        DECIMAL(10,2),
  notes       TEXT,
  UNIQUE (group_id, first_name, last_name, date)
);

-- 7. Staff profiles
CREATE TABLE staff_profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name  TEXT,
  role          TEXT DEFAULT 'editor'
);

-- Indexes
CREATE INDEX idx_bookings_date      ON bookings(date);
CREATE INDEX idx_bookings_group_id  ON bookings(group_id);
CREATE INDEX idx_bookings_category  ON bookings(category);
