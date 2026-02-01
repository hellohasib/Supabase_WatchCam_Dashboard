-- =====================================================
-- Timezone Fix for Attendance System
-- =====================================================
-- This script fixes the timezone handling issue where
-- timestamps from recognized_faces are already in 
-- Asia/Dhaka (UTC+6) but marked as UTC.
--
-- Run this in Supabase SQL Editor AFTER the main migration
-- =====================================================

-- 1. Update the trigger function to handle timezone correctly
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
  
  -- IMPORTANT: recognized_faces.time is stored as UTC but is actually Asia/Dhaka time
  -- We need to interpret it as Asia/Dhaka time, not convert it
  -- Method: Remove the UTC timezone, then add Asia/Dhaka timezone
  v_recognition_time := (NEW.time AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka';
  
  -- Get the date in Asia/Dhaka timezone
  v_attendance_date := (NEW.time AT TIME ZONE 'UTC')::date;
  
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
    v_recognition_time,  -- Properly timezone-aware timestamp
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
Handles timezone conversion from recognized_faces (stored as UTC but actually Asia/Dhaka).
Creates new record for first recognition of the day, updates check-out time for subsequent recognitions.';


-- 2. Fix existing attendance records
-- =====================================================

-- Update all existing attendance records to have correct timezone
UPDATE attendance
SET 
  check_in_time = (check_in_time AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka',
  check_out_time = (check_out_time AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka',
  updated_at = NOW()
WHERE 
  -- Only update records that haven't been fixed yet
  -- (check if timezone is UTC by comparing with Asia/Dhaka converted version)
  check_in_time::text LIKE '%+00';

-- Show summary of changes
SELECT 
  'Fixed ' || COUNT(*) || ' attendance records to Asia/Dhaka timezone' as result
FROM attendance;


-- 3. Verify the fix
-- =====================================================

-- Check the timezone of timestamps
SELECT 
  usr_id,
  usr_name,
  attendance_date,
  check_in_time,
  check_out_time,
  -- These should now show correct times
  check_in_time::text as check_in_with_tz,
  check_out_time::text as check_out_with_tz
FROM attendance
ORDER BY attendance_date DESC, check_in_time DESC
LIMIT 5;


-- =====================================================
-- Migration Complete!
-- =====================================================
-- The attendance table now correctly stores times in
-- Asia/Dhaka timezone (UTC+6).
--
-- New face recognitions will automatically be stored
-- with correct timezone.
-- =====================================================
