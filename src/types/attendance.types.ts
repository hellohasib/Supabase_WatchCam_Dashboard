export interface AttendanceRecord {
    id: number;
    face_uuid: string;
    usr_id: string;
    usr_name: string;
    attendance_date: string; // ISO date string
    check_in_time: string; // ISO timestamp
    check_out_time: string; // ISO timestamp
    total_duration: string; // PostgreSQL interval string (e.g., "08:30:00")
    recognition_count: number;
    created_at: string;
    updated_at: string;
}

export interface AttendanceStats {
    totalDays: number;
    totalEmployees: number;
    totalRecognitions: number;
    averageDuration: string;
}

export interface AttendanceFilters {
    startDate?: string;
    endDate?: string;
    userId?: string;
    userName?: string;
}

export interface RecognitionDetail {
    id: string;
    face_uuid_fk: string;
    usr_id: string;
    usr_name: string;
    time: string; // ISO timestamp - actual column name in DB
    created_at: string;
}
