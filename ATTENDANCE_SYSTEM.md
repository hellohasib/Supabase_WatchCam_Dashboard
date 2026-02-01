# Attendance System Documentation

## Overview

The WatchCam Attendance System automatically tracks employee attendance by monitoring face recognition events. When a person is recognized by the camera system, their attendance is automatically recorded or updated.

## How It Works

### Automatic Attendance Tracking

1. **Face Recognition Event**: When a face is recognized, a new row is inserted into the `recognized_faces` table
2. **Trigger Fires**: The `trg_update_attendance` trigger automatically executes
3. **Attendance Update**: The system either:
   - **Creates** a new attendance record if it's the person's first recognition of the day
   - **Updates** the existing record's check-out time if they were already seen today

### Data Flow

```
recognized_faces (INSERT)
    ↓
trg_update_attendance (trigger)
    ↓
update_attendance_from_recognition() (function)
    ↓
attendance (INSERT or UPDATE)
```

## Database Schema

### `attendance` Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | BIGSERIAL | Primary key |
| `face_uuid` | UUID | Reference to face table (who) |
| `usr_id` | TEXT | Employee/user ID (denormalized) |
| `usr_name` | TEXT | Employee name (denormalized) |
| `attendance_date` | DATE | Date of attendance (without time) |
| `check_in_time` | TIMESTAMPTZ | First recognition time of the day |
| `check_out_time` | TIMESTAMPTZ | Last recognition time of the day |
| `total_duration` | INTERVAL | Auto-calculated time between check-in and check-out |
| `recognition_count` | INTEGER | Number of times seen during the day |
| `created_at` | TIMESTAMPTZ | Record creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp |

### Constraints

- **UNIQUE(face_uuid, attendance_date)**: Ensures only one attendance record per person per day
- **Foreign Key**: `face_uuid` references `face.face_uuid` with CASCADE delete

### Indexes

- `idx_attendance_face_uuid`: Fast lookups by person
- `idx_attendance_usr_id`: Fast lookups by employee ID
- `idx_attendance_date`: Fast lookups by date
- `idx_attendance_date_range`: Optimized for date range queries
- `idx_attendance_created_at`: Fast sorting by creation time

## Example Scenarios

### Scenario 1: Employee arrives (8:30 AM)

**Input**: Face recognized at `2026-01-22 08:30:15`

**Result**: New attendance record created

```json
{
  "face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd",
  "usr_id": "EMP001",
  "usr_name": "John Doe",
  "attendance_date": "2026-01-22",
  "check_in_time": "2026-01-22 08:30:15",
  "check_out_time": "2026-01-22 08:30:15",
  "total_duration": "00:00:00",
  "recognition_count": 1
}
```

### Scenario 2: Employee seen during day (12:45 PM)

**Input**: Same face recognized at `2026-01-22 12:45:30`

**Result**: Existing record updated

```json
{
  "check_in_time": "2026-01-22 08:30:15",  // Unchanged
  "check_out_time": "2026-01-22 12:45:30",  // Updated
  "total_duration": "04:15:15",              // Auto-calculated
  "recognition_count": 2                     // Incremented
}
```

### Scenario 3: Employee leaves (5:15 PM)

**Input**: Same face recognized at `2026-01-22 17:15:00`

**Result**: Check-out time updated again

```json
{
  "check_in_time": "2026-01-22 08:30:15",   // Still unchanged
  "check_out_time": "2026-01-22 17:15:00",  // Latest recognition
  "total_duration": "08:44:45",              // Full workday duration
  "recognition_count": 3
}
```

### Scenario 4: Next day arrival (9:00 AM)

**Input**: Same face recognized at `2026-01-23 09:00:00`

**Result**: New attendance record for new date

```json
{
  "attendance_date": "2026-01-23",           // Different date
  "check_in_time": "2026-01-23 09:00:00",
  "check_out_time": "2026-01-23 09:00:00",
  "total_duration": "00:00:00",
  "recognition_count": 1
}
```

## Installation Instructions

### Step 1: Run Migration

1. Open your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Copy the contents of `attendance_migration.sql`
4. Click **Run**

### Step 2: Verify Installation

Run the test queries in `attendance_test.sql` to ensure everything is working correctly.

### Step 3: Backfill Historical Data (Optional)

If you have existing recognition data and want to populate attendance records:

1. Open `attendance_test.sql`
2. Find **Test 7: Backfill existing data**
3. Uncomment the SQL statements
4. Run the backfill query

⚠️ **Warning**: Only run the backfill query ONCE!

## Querying Attendance Data

### Get Today's Attendance

```sql
SELECT 
  usr_id,
  usr_name,
  check_in_time,
  check_out_time,
  total_duration,
  recognition_count
FROM attendance
WHERE attendance_date = CURRENT_DATE
ORDER BY check_in_time;
```

### Get Attendance for Date Range

```sql
SELECT *
FROM attendance
WHERE attendance_date BETWEEN '2026-01-01' AND '2026-01-31'
  AND usr_id = 'EMP001'
ORDER BY attendance_date DESC;
```

### Find Employees Currently at Work

```sql
-- Employees who checked in today but haven't been seen in last 2 hours
-- (likely still at work based on lack of recent check-out update)
SELECT 
  usr_id,
  usr_name,
  check_in_time,
  check_out_time,
  NOW() - check_out_time as last_seen_ago
FROM attendance
WHERE attendance_date = CURRENT_DATE
  AND check_out_time < NOW() - INTERVAL '2 hours'
ORDER BY check_out_time DESC;
```

### Calculate Average Work Hours

```sql
SELECT 
  usr_id,
  usr_name,
  COUNT(*) as days_present,
  AVG(EXTRACT(EPOCH FROM total_duration)/3600) as avg_hours_per_day
FROM attendance
WHERE attendance_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY usr_id, usr_name
ORDER BY avg_hours_per_day DESC;
```

## API Integration (Future)

You can create a Supabase RPC function to query attendance data:

```sql
CREATE OR REPLACE FUNCTION get_attendance_summary(
  p_from_date DATE,
  p_to_date DATE,
  p_usr_id TEXT DEFAULT NULL
)
RETURNS TABLE (
  usr_id TEXT,
  usr_name TEXT,
  total_days INTEGER,
  avg_duration INTERVAL,
  total_recognitions BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.usr_id,
    a.usr_name,
    COUNT(DISTINCT a.attendance_date)::INTEGER as total_days,
    AVG(a.total_duration) as avg_duration,
    SUM(a.recognition_count) as total_recognitions
  FROM attendance a
  WHERE a.attendance_date BETWEEN p_from_date AND p_to_date
    AND (p_usr_id IS NULL OR a.usr_id = p_usr_id)
  GROUP BY a.usr_id, a.usr_name
  ORDER BY total_days DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

Call from your application:

```javascript
const { data, error } = await supabase.rpc('get_attendance_summary', {
  p_from_date: '2026-01-01',
  p_to_date: '2026-01-31',
  p_usr_id: 'EMP001'
});
```

## Security (Row Level Security)

The migration script includes RLS policies:

- **Authenticated users**: Can view all attendance records
- **Service role**: Full access (insert, update, delete)

Modify these policies based on your security requirements.

## Maintenance

### Update Trigger Logic

If you need to modify the attendance logic, edit the function:

```sql
CREATE OR REPLACE FUNCTION update_attendance_from_recognition()
RETURNS TRIGGER AS $$
-- Your custom logic here
$$ LANGUAGE plpgsql;
```

The trigger will automatically use the updated function.

### Monitoring

Monitor trigger performance:

```sql
-- Check recent attendance updates
SELECT 
  usr_id,
  attendance_date,
  updated_at,
  recognition_count
FROM attendance
ORDER BY updated_at DESC
LIMIT 50;
```

## Troubleshooting

### Issue: Attendance not updating

**Check 1**: Verify trigger exists

```sql
SELECT * FROM pg_trigger WHERE tgname = 'trg_update_attendance';
```

**Check 2**: Check function exists

```sql
SELECT proname FROM pg_proc WHERE proname = 'update_attendance_from_recognition';
```

**Check 3**: Look for errors in function

```sql
-- Run a manual insert to see if errors occur
SELECT update_attendance_from_recognition();
```

### Issue: Duplicate attendance records

This shouldn't happen due to the UNIQUE constraint. If you see duplicates, check:

```sql
-- Find duplicates
SELECT face_uuid, attendance_date, COUNT(*)
FROM attendance
GROUP BY face_uuid, attendance_date
HAVING COUNT(*) > 1;
```

## Uninstallation

If you need to remove the attendance system:

1. Run `attendance_rollback.sql`
2. All triggers, functions, policies, and data will be removed

⚠️ **Warning**: This is permanent and cannot be undone!

## Support

For questions or issues, refer to:

- `attendance_migration.sql` - Installation script
- `attendance_test.sql` - Testing and examples  
- `attendance_rollback.sql` - Removal script
