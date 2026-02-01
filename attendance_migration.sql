-- =====================================================
-- WatchCam Attendance System Migration
-- =====================================================
-- This script creates the attendance tracking system
-- that automatically maintains check-in/check-out records
-- based on face recognition events.
--
-- Run this script in Supabase SQL Editor
-- =====================================================

-- 1. Create the attendance table
-- =====================================================

CREATE TABLE IF NOT EXISTS attendance (
  id BIGSERIAL PRIMARY KEY,
  
  -- Person identification (linked to face table)
  face_uuid UUID NOT NULL REFERENCES face(face_uuid) ON DELETE CASCADE,
  usr_id TEXT NOT NULL,
  usr_name TEXT NOT NULL,
  
  -- Attendance tracking fields
  attendance_date DATE NOT NULL,
  check_in_time TIMESTAMPTZ NOT NULL,
  check_out_time TIMESTAMPTZ NOT NULL,
  
  -- Computed duration (auto-calculated)
  total_duration INTERVAL GENERATED ALWAYS AS (check_out_time - check_in_time) STORED,
  
  -- Metadata
  recognition_count INTEGER DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Constraint: One attendance record per person per day
  CONSTRAINT unique_attendance_per_day UNIQUE(face_uuid, attendance_date)
);

-- Add helpful comment
COMMENT ON TABLE attendance IS 'Tracks daily attendance with automatic check-in/check-out from face recognition events';
COMMENT ON COLUMN attendance.check_in_time IS 'First recognition timestamp of the day';
COMMENT ON COLUMN attendance.check_out_time IS 'Last recognition timestamp of the day (continuously updated)';
COMMENT ON COLUMN attendance.total_duration IS 'Computed duration between check-in and check-out';
COMMENT ON COLUMN attendance.recognition_count IS 'Number of times recognized during the day';


-- 2. Create indexes for performance
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_attendance_face_uuid 
  ON attendance(face_uuid);

CREATE INDEX IF NOT EXISTS idx_attendance_usr_id 
  ON attendance(usr_id);

CREATE INDEX IF NOT EXISTS idx_attendance_date 
  ON attendance(attendance_date);

CREATE INDEX IF NOT EXISTS idx_attendance_date_range 
  ON attendance(attendance_date, face_uuid);

CREATE INDEX IF NOT EXISTS idx_attendance_created_at 
  ON attendance(created_at);


-- 3. Create the trigger function
-- =====================================================

CREATE OR REPLACE FUNCTION update_attendance_from_recognition()
RETURNS TRIGGER AS $$
DECLARE
  v_face_uuid UUID;
  v_usr_id TEXT;
  v_usr_name TEXT;
  v_recognition_time TIMESTAMPTZ;
  v_attendance_date DATE;
BEGIN
  -- Extract data from the new recognized_faces record
  v_face_uuid := NEW.face_uuid_fk;
  v_recognition_time := NEW.time;
  v_attendance_date := DATE(v_recognition_time);
  
  -- Get user details from the face table
  SELECT usr_id, usr_name 
  INTO v_usr_id, v_usr_name
  FROM face 
  WHERE face_uuid = v_face_uuid;
  
  -- Skip processing if face not found (defensive programming)
  IF v_usr_id IS NULL THEN
    RAISE NOTICE 'Face UUID % not found in face table, skipping attendance update', v_face_uuid;
    RETURN NEW;
  END IF;
  
  -- Insert new attendance record or update existing one
  INSERT INTO attendance (
    face_uuid,
    usr_id,
    usr_name,
    attendance_date,
    check_in_time,
    check_out_time,
    recognition_count
  ) VALUES (
    v_face_uuid,
    v_usr_id,
    v_usr_name,
    v_attendance_date,
    v_recognition_time,  -- First recognition = check-in time
    v_recognition_time,  -- Initially, check-out = check-in
    1
  )
  ON CONFLICT (face_uuid, attendance_date) 
  DO UPDATE SET
    check_out_time = v_recognition_time,  -- Update to latest recognition time
    recognition_count = attendance.recognition_count + 1,
    updated_at = NOW();
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION update_attendance_from_recognition() IS 
'Automatically updates attendance records when a face is recognized. 
Creates new record for first recognition of the day, updates check-out time for subsequent recognitions.';


-- 4. Create the trigger
-- =====================================================

DROP TRIGGER IF EXISTS trg_update_attendance ON recognized_faces;

CREATE TRIGGER trg_update_attendance
AFTER INSERT ON recognized_faces
FOR EACH ROW
EXECUTE FUNCTION update_attendance_from_recognition();

COMMENT ON TRIGGER trg_update_attendance ON recognized_faces IS 
'Fires after each face recognition event to maintain attendance records';


-- 5. Enable Row Level Security (RLS) - Optional but recommended
-- =====================================================

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can read all attendance records
CREATE POLICY "Authenticated users can view attendance"
  ON attendance
  FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Service role can do everything
CREATE POLICY "Service role has full access"
  ON attendance
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);


-- =====================================================
-- Migration Complete!
-- =====================================================
-- Next steps:
-- 1. Run the test script (attendance_test.sql) to verify
-- 2. Check that existing recognized_faces data populates attendance
-- =====================================================
