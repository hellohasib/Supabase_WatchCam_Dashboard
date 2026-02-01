# Timezone Fix - Quick Reference

## Problem

Timestamps in `recognized_faces` table are stored as UTC (`+00`) but actually contain Bangladesh local time (UTC+6). This caused times to display incorrectly when converted again.

## Solution

Fixed at database level with proper timezone handling.

## Steps to Apply Fix

### 1. Run the Timezone Fix Migration

Open Supabase SQL Editor and run:

```sql
-- File: attendance_timezone_fix.sql
```

This migration does 3 things:

1. **Updates the trigger function** to properly interpret incoming timestamps
2. **Fixes existing data** in the attendance table
3. **Verifies** the changes

### 2. Verify the Fix

After running the migration, check your data:

```sql
SELECT 
  usr_id,
  usr_name,
  check_in_time,
  check_out_time,
  check_in_time::text as timezone_check
FROM attendance
ORDER BY attendance_date DESC
LIMIT 3;
```

**Expected result:**

- `check_in_time` should now show `+06` instead of `+00`
- Example: `2026-01-22 18:40:32+06` (correct) instead of `2026-01-22 18:40:32+00` (wrong)

### 3. Test in the UI

1. Refresh the attendance page: `http://localhost:5173/attendance`
2. Times should now display correctly in Bangladesh time
3. If you see `18:40:32` in database, it should show as `6:40 PM` on the page

## What Changed

### Database Trigger Function

**Before:**

```sql
v_recognition_time := NEW.time;
```

**After:**

```sql
v_recognition_time := (NEW.time AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka';
```

This reinterprets the timestamp from UTC notation to Asia/Dhaka, preserving the wall-clock time.

### Existing Data Update

```sql
UPDATE attendance
SET 
  check_in_time = (check_in_time AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka',
  check_out_time = (check_out_time AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Dhaka'
WHERE check_in_time::text LIKE '%+00';
```

## Frontend Changes

Removed the timezone conversion in JavaScript since database now stores correct timezone:

```typescript
// Before (incorrect - double conversion):
toLocaleTimeString('en-US', {
    timeZone: 'Asia/Dhaka'  // Added 6 hours again!
});

// After (correct - use database timezone):
toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
});
```

## Testing Checklist

- [ ] Run `attendance_timezone_fix.sql` in Supabase
- [ ] Verify timestamps show `+06` in database
- [ ] Refresh attendance page in browser
- [ ] Confirm times display correctly (e.g., 6:40 PM for 18:40:32)
- [ ] Test with new face recognition event
- [ ] Verify new records also have correct timezone

## Rollback (If Needed)

If something goes wrong:

```sql
-- Revert to UTC
UPDATE attendance
SET 
  check_in_time = (check_in_time AT TIME ZONE 'Asia/Dhaka') AT TIME ZONE 'UTC',
  check_out_time = (check_out_time AT TIME ZONE 'Asia/Dhaka') AT TIME ZONE 'UTC';
```

Then restore the original trigger function from `attendance_migration.sql`.
