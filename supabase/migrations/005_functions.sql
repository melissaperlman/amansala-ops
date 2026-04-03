-- Detect room scheduling conflicts for a given date

CREATE OR REPLACE FUNCTION detect_room_conflicts(target_date DATE)
RETURNS TABLE(booking_id_a UUID, booking_id_b UUID, room TEXT, overlap_start TIME, overlap_end TIME)
AS $$
  SELECT a.id, b.id, a.room,
    GREATEST(a.start_time, b.start_time),
    LEAST(a.end_time, b.end_time)
  FROM bookings a JOIN bookings b
    ON a.date = b.date AND a.room = b.room
    AND a.id < b.id
    AND a.room != '' AND a.room != 'Beach'
    AND a.start_time < b.end_time AND b.start_time < a.end_time
  WHERE a.date = target_date;
$$ LANGUAGE sql STABLE;
