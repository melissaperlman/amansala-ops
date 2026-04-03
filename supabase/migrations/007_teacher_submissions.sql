-- Teacher schedule submissions (public insert, staff read)

CREATE TABLE teacher_submissions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_name    TEXT NOT NULL,
  group_name      TEXT,
  arrival_date    DATE,
  departure_date  DATE,
  pax             INT,
  morning_time    TEXT,
  schedule_data   JSONB NOT NULL,
  days            JSONB,
  schedule_text   TEXT,
  status          TEXT DEFAULT 'pending',
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE teacher_submissions ENABLE ROW LEVEL SECURITY;

-- Anyone can insert (public schedule builder)
CREATE POLICY anon_insert ON teacher_submissions
  FOR INSERT
  WITH CHECK (true);

-- Only authenticated staff can read/update/delete
CREATE POLICY auth_read ON teacher_submissions
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY auth_update ON teacher_submissions
  FOR UPDATE
  USING (auth.role() = 'authenticated');

CREATE POLICY auth_delete ON teacher_submissions
  FOR DELETE
  USING (auth.role() = 'authenticated');
