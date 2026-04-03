-- Row Level Security: all authenticated users get full access

ALTER TABLE groups             ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings           ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_details       ENABLE ROW LEVEL SECURITY;
ALTER TABLE tour_signups       ENABLE ROW LEVEL SECURITY;
ALTER TABLE dietary_profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_arrivals ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_profiles     ENABLE ROW LEVEL SECURITY;

CREATE POLICY auth_all ON groups             FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY auth_all ON bookings           FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY auth_all ON tour_details       FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY auth_all ON tour_signups       FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY auth_all ON dietary_profiles   FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY auth_all ON transport_arrivals FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY auth_all ON staff_profiles     FOR ALL USING (auth.role() = 'authenticated');
