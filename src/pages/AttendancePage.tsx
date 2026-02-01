import React, { useState, useEffect } from 'react';
import { attendanceService } from '../services/attendance.service';
import { AttendanceRecord, RecognitionDetail } from '../types/attendance.types';
import { showToast } from '../utils/notifications';
import {
    Calendar,
    Clock,
    Users,
    Activity,
    Search,
    Download,
    ChevronLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './AttendancePage.css';

export const AttendancePage: React.FC = () => {
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [stats, setStats] = useState({
        totalDays: 0,
        totalEmployees: 0,
        totalRecognitions: 0
    });
    const [recognitionDetails, setRecognitionDetails] = useState<RecognitionDetail[]>([]);
    const [loadingRecognitions, setLoadingRecognitions] = useState(false);
    const [tooltipVisible, setTooltipVisible] = useState<number | null>(null);
    const navigate = useNavigate();

    // Set default to today
    useEffect(() => {
        const today = new Date();
        setSelectedDate(today.toISOString().split('T')[0]);
    }, []);

    const loadAttendance = async () => {
        try {
            setLoading(true);
            const data = await attendanceService.getAttendance({
                date: selectedDate || undefined
            });
            setAttendance(data);

            // Load stats
            const statsData = await attendanceService.getAttendanceStats(
                selectedDate || undefined
            );
            setStats(statsData);
        } catch (error: any) {
            console.error('Error loading attendance:', error);
            showToast('Failed to load attendance data', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (selectedDate) {
            loadAttendance();
        }
    }, [selectedDate]);

    const filteredAttendance = attendance.filter(record => {
        const matchesSearch =
            record.usr_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            record.usr_id.toLowerCase().includes(searchTerm.toLowerCase());
        return matchesSearch;
    });

    const formatDuration = (duration: string) => {
        if (!duration) return '0h 0m';

        // Parse PostgreSQL interval format (e.g., "08:30:00" or "1 day 08:30:00")
        const timeMatch = duration.match(/(\d+):(\d+):(\d+)/);
        if (!timeMatch) return duration;

        const hours = parseInt(timeMatch[1]);
        const minutes = parseInt(timeMatch[2]);

        return `${hours}h ${minutes}m`;
    };

    const formatTime = (timestamp: string) => {
        // Database now stores times with proper timezone (Asia/Dhaka)
        // Just display them directly
        return new Date(timestamp).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const handleRecognitionClick = async (record: AttendanceRecord) => {
        if (tooltipVisible === record.id) {
            setTooltipVisible(null);
            return;
        }

        try {
            setLoadingRecognitions(true);
            setTooltipVisible(record.id);
            const details = await attendanceService.getRecognitionDetails(
                record.face_uuid,
                record.attendance_date
            );
            setRecognitionDetails(details);
        } catch (error) {
            console.error('Error loading recognition details:', error);
            showToast('Failed to load recognition details', 'error');
            setTooltipVisible(null);
        } finally {
            setLoadingRecognitions(false);
        }
    };

    const exportToCSV = () => {
        const headers = ['Date', 'Employee ID', 'Employee Name', 'Check In', 'Check Out', 'Duration', 'Recognitions'];
        const rows = filteredAttendance.map(record => [
            record.attendance_date,
            record.usr_id,
            record.usr_name,
            formatTime(record.check_in_time),
            formatTime(record.check_out_time),
            formatDuration(record.total_duration),
            record.recognition_count
        ]);

        const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attendance_${selectedDate || 'all'}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        showToast('Attendance exported to CSV', 'success');
    };

    return (
        <div className="attendance-page">
            {/* Header */}
            <header className="page-header">
                <div className="header-content">
                    <div className="header-title-section">
                        <button onClick={() => navigate('/')} className="btn-back">
                            <ChevronLeft size={20} />
                        </button>
                        <div>
                            <h1>Attendance Records</h1>
                            <p>Track and monitor employee attendance</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Statistics */}
            <div className="stats-grid">
                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(200, 90%, 55%), hsl(220, 90%, 65%))' }}>
                        <Calendar size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.totalDays}</div>
                        <div className="stat-label">Total Days</div>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(142, 76%, 45%), hsl(162, 76%, 55%))' }}>
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.totalEmployees}</div>
                        <div className="stat-label">Unique Employees</div>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(280, 80%, 60%), hsl(300, 80%, 70%))' }}>
                        <Activity size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.totalRecognitions}</div>
                        <div className="stat-label">Total Recognitions</div>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(38, 92%, 50%), hsl(48, 92%, 60%))' }}>
                        <Clock size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{filteredAttendance.length}</div>
                        <div className="stat-label">Records</div>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="controls-section">
                <div className="date-filters">
                    <div className="date-input-group">
                        <label>Select Date</label>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="date-input"
                        />
                    </div>
                    <button
                        onClick={() => setSelectedDate('')}
                        className="btn-secondary"
                        style={{ alignSelf: 'flex-end' }}
                    >
                        Show All Dates
                    </button>
                </div>

                <div className="search-export-group">
                    <div className="search-wrapper">
                        <Search size={18} className="search-icon" />
                        <input
                            type="text"
                            placeholder="Search by name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                    </div>
                    <button onClick={exportToCSV} className="btn-secondary" disabled={filteredAttendance.length === 0}>
                        <Download size={18} />
                        Export CSV
                    </button>
                </div>
            </div>

            {/* Attendance Table */}
            <div className="attendance-content">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner"></div>
                        <p>Loading attendance records...</p>
                    </div>
                ) : filteredAttendance.length === 0 ? (
                    <div className="empty-state">
                        <Calendar size={64} strokeWidth={1} />
                        <h3>No attendance records found</h3>
                        <p>
                            {searchTerm
                                ? 'Try adjusting your search term'
                                : 'No attendance data available for the selected date range'}
                        </p>
                    </div>
                ) : (
                    <div className="table-wrapper">
                        <table className="attendance-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Employee ID</th>
                                    <th>Employee Name</th>
                                    <th>Check In</th>
                                    <th>Check Out</th>
                                    <th>Duration</th>
                                    <th>Recognitions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredAttendance.map((record) => (
                                    <tr key={record.id}>
                                        <td className="date-cell">
                                            {formatDate(record.attendance_date)}
                                        </td>
                                        <td className="id-cell">{record.usr_id}</td>
                                        <td className="name-cell">{record.usr_name}</td>
                                        <td className="time-cell">
                                            <span className="time-badge check-in">
                                                {formatTime(record.check_in_time)}
                                            </span>
                                        </td>
                                        <td className="time-cell">
                                            <span className="time-badge check-out">
                                                {formatTime(record.check_out_time)}
                                            </span>
                                        </td>
                                        <td className="duration-cell">
                                            <span className="duration-badge">
                                                {formatDuration(record.total_duration)}
                                            </span>
                                        </td>
                                        <td className="count-cell" style={{ position: 'relative' }}>
                                            <span
                                                className="count-badge clickable"
                                                onClick={() => handleRecognitionClick(record)}
                                                title="Click to view recognition times"
                                            >
                                                {record.recognition_count}
                                            </span>

                                            {/* Recognition Times Tooltip */}
                                            {tooltipVisible === record.id && (
                                                <div className="recognition-tooltip">
                                                    <div className="tooltip-header">
                                                        <h4>Recognition Times</h4>
                                                        <button
                                                            className="tooltip-close"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setTooltipVisible(null);
                                                            }}
                                                        >
                                                            ×
                                                        </button>
                                                    </div>
                                                    <div className="tooltip-content">
                                                        {loadingRecognitions ? (
                                                            <div className="tooltip-loading">
                                                                <div className="spinner-small"></div>
                                                                <span>Loading...</span>
                                                            </div>
                                                        ) : recognitionDetails.length > 0 ? (
                                                            <div className="recognition-list">
                                                                {recognitionDetails.map((detail, idx) => (
                                                                    <div key={detail.id} className="recognition-item">
                                                                        <span className="recognition-number">{idx + 1}.</span>
                                                                        <span className="recognition-time">
                                                                            {formatTime(detail.time)}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        ) : (
                                                            <p className="no-data">No recognition data found</p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};
