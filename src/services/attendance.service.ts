import { supabase } from '../lib/supabaseClient';
import { AttendanceRecord, RecognitionDetail } from '../types/attendance.types';

export const attendanceService = {
    /**
     * Get all attendance records with optional filtering
     */
    async getAttendance(filters?: {
        date?: string;
        userId?: string;
    }): Promise<AttendanceRecord[]> {
        let query = supabase
            .from('attendance')
            .select('*')
            .order('attendance_date', { ascending: false })
            .order('check_out_time', { ascending: false });

        // Apply filters
        if (filters?.date) {
            // Filter by specific date
            query = query.eq('attendance_date', filters.date);
        }

        if (filters?.userId) {
            query = query.eq('usr_id', filters.userId);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching attendance:', error);
            throw new Error(error.message);
        }

        return data || [];
    },

    /**
     * Get attendance for a specific user
     */
    async getAttendanceByUser(userId: string, date?: string): Promise<AttendanceRecord[]> {
        return this.getAttendance({ userId, date });
    },

    /**
     * Get attendance for today
     */
    async getTodayAttendance(): Promise<AttendanceRecord[]> {
        const today = new Date().toISOString().split('T')[0];
        return this.getAttendance({ date: today });
    },

    /**
     * Get attendance statistics
     */
    async getAttendanceStats(date?: string): Promise<{
        totalDays: number;
        totalEmployees: number;
        totalRecognitions: number;
    }> {
        let query = supabase
            .from('attendance')
            .select('*');

        if (date) {
            query = query.eq('attendance_date', date);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching stats:', error);
            throw new Error(error.message);
        }

        const uniqueDates = new Set(data?.map(r => r.attendance_date) || []);
        const uniqueEmployees = new Set(data?.map(r => r.face_uuid) || []);
        const totalRecognitions = data?.reduce((sum, r) => sum + (r.recognition_count || 0), 0) || 0;

        return {
            totalDays: uniqueDates.size,
            totalEmployees: uniqueEmployees.size,
            totalRecognitions
        };
    },

    /**
     * Get all recognition details for a specific user on a specific date
     */
    async getRecognitionDetails(faceUuid: string, date: string): Promise<RecognitionDetail[]> {
        // Get start and end of the day for the selected date in Bangladesh timezone (UTC+6)
        const startDate = new Date(date + 'T00:00:00+06:00');
        const endDate = new Date(date + 'T23:59:59+06:00');

        const { data, error } = await supabase
            .from('recognized_faces')
            .select('*')
            .eq('face_uuid_fk', faceUuid)
            .filter('time', 'gte', startDate.toISOString())
            .filter('time', 'lte', endDate.toISOString())
            .order('time', { ascending: true });

        if (error) {
            console.error('Error fetching recognition details:', error);
            throw new Error(error.message);
        }

        return data || [];
    }
};
