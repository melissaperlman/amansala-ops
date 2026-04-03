-- Enum types for the Amansala Ops system

CREATE TYPE booking_status AS ENUM ('confirmed', 'requested', 'conflict');
CREATE TYPE booking_category AS ENUM ('classes', 'meals', 'tours', 'soul');
