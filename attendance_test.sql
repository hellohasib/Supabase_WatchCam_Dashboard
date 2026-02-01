-- =====================================================
-- Attendance System Test Script
-- =====================================================
-- This script helps you verify the attendance system
-- is working correctly.
-- =====================================================

-- Test 1: View current attendance records
-- =====================================================
SELECT 
  id,
  usr_id,
  usr_name,
  attendance_date,
  check_in_time,
  check_out_time,
  total_duration,
  recognition_count,
  created_at,
  updated_at
FROM attendance
ORDER BY attendance_date DESC, check_in_time DESC
LIMIT 20;


-- Test 2: Check today's attendance
-- =====================================================
SELECT 
  usr_id,
  usr_name,
  TO_CHAR(check_in_time, 'HH24:MI:SS') as check_in,
  TO_CHAR(check_out_time, 'HH24:MI:SS') as check_out,
  total_duration,
  recognition_count
FROM attendance
WHERE attendance_date = CURRENT_DATE
ORDER BY check_in_time;


-- Test 3: Attendance summary by date
-- =====================================================
SELECT 
  attendance_date,
  COUNT(DISTINCT face_uuid) as total_employees,
  COUNT(*) as total_records,
  SUM(recognition_count) as total_recognitions
FROM attendance
GROUP BY attendance_date
ORDER BY attendance_date DESC
LIMIT 10;


-- Test 4: Individual employee attendance history
-- =====================================================
-- Replace 'EMP001' with an actual usr_id from your system
SELECT 
  attendance_date,
  TO_CHAR(check_in_time, 'YYYY-MM-DD HH24:MI:SS') as check_in,
  TO_CHAR(check_out_time, 'YYYY-MM-DD HH24:MI:SS') as check_out,
  total_duration,
  recognition_count
FROM attendance
WHERE usr_id = 'EMP001'  -- Change this to test specific employee
ORDER BY attendance_date DESC
LIMIT 30;


-- Test 5: Verify trigger is working
-- =====================================================
-- This shows the most recent recognized_faces entries
-- and their corresponding attendance records
SELECT 
  rf.id as recognition_id,
  rf.employee_id,
  rf.time as recognition_time,
  a.attendance_date,
  a.check_in_time,
  a.check_out_time,
  a.recognition_count
FROM recognized_faces rf
LEFT JOIN attendance a 
  ON rf.face_uuid_fk = a.face_uuid 
  AND DATE(rf.time) = a.attendance_date
ORDER BY rf.time DESC
LIMIT 20;


-- Test 6: Find employees with long work hours
-- =====================================================
SELECT 
  usr_id,
  usr_name,
  attendance_date,
  total_duration,
  EXTRACT(EPOCH FROM total_duration)/3600 as hours_worked
FROM attendance
WHERE total_duration > INTERVAL '8 hours'
ORDER BY total_duration DESC
LIMIT 10;


-- Test 7: Backfill existing data (OPTIONAL)
-- =====================================================
-- If you have existing data in recognized_faces, 
-- this will populate the attendance table with historical data.
-- WARNING: Only run this ONCE after creating the attendance table!
-- Uncomment the lines below to execute:

/*
INSERT INTO attendance (
  face_uuid,
  usr_id,
  usr_name,
  attendance_date,
  check_in_time,
  check_out_time,
  recognition_count
)
SELECT 
  rf.face_uuid_fk as face_uuid,
  f.usr_id,
  f.usr_name,
  DATE(rf.time) as attendance_date,
  MIN(rf.time) as check_in_time,
  MAX(rf.time) as check_out_time,
  COUNT(*) as recognition_count
FROM recognized_faces rf
INNER JOIN face f ON f.face_uuid = rf.face_uuid_fk
GROUP BY rf.face_uuid_fk, f.usr_id, f.usr_name, DATE(rf.time)
ON CONFLICT (face_uuid, attendance_date) DO NOTHING;

SELECT 'Backfill complete. ' || COUNT(*) || ' attendance records created.' as result
FROM attendance;
*/


-- Test 8: Monitor attendance in real-time
-- =====================================================
-- Use this to watch attendance updates as they happen
SELECT 
  a.usr_id,
  a.usr_name,
  a.attendance_date,
  a.check_in_time,
  a.check_out_time,
  a.recognition_count,
  a.updated_at,
  NOW() - a.updated_at as last_update_age
FROM attendance a
WHERE a.attendance_date = CURRENT_DATE
ORDER BY a.updated_at DESC;


-- =====================================================
-- Testing Complete!
-- =====================================================
