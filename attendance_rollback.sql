-- =====================================================
-- Rollback Script - Remove Attendance System
-- =====================================================
-- Use this script if you need to completely remove
-- the attendance system and start over.
-- WARNING: This will delete all attendance data!
-- =====================================================

-- Drop the trigger first
DROP TRIGGER IF EXISTS trg_update_attendance ON recognized_faces;

-- Drop the function
DROP FUNCTION IF EXISTS update_attendance_from_recognition();

-- Drop policies
DROP POLICY IF EXISTS "Authenticated users can view attendance" ON attendance;
DROP POLICY IF EXISTS "Service role has full access" ON attendance;

-- Drop the table (this deletes all data!)
DROP TABLE IF EXISTS attendance;

-- Confirmation
SELECT 'Attendance system successfully removed' as status;
