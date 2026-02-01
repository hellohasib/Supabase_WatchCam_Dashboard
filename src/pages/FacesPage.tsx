import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { faceService } from '../services/face.service';
import { Face } from '../types/face.types';
import { FaceCard } from '../components/FaceCard';
import { EnrollFaceModal } from '../components/EnrollFaceModal';
import { showToast } from '../utils/notifications';
import { UserPlus, LogOut, Users, UserCheck, UserX, AlertCircle, Calendar } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './FacesPage.css';

export const FacesPage: React.FC = () => {
    const [faces, setFaces] = useState<Face[]>([]);
    const [loading, setLoading] = useState(true);
    const [showEnrollModal, setShowEnrollModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const { logout } = useAuth();
    const navigate = useNavigate();

    const loadFaces = async () => {
        try {
            setLoading(true);
            const data = await faceService.getAllFaces();
            setFaces(data);
        } catch (error: any) {
            console.error('Error loading faces:', error);
            showToast('Failed to load faces', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadFaces();
    }, []);

    const handleLogout = () => {
        logout();
        showToast('Logged out successfully', 'info');
    };

    const filteredFaces = faces.filter(face => {
        const matchesSearch =
            face.usr_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            face.usr_id.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || face.status === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const stats = {
        total: faces.length,
        enrolled: faces.filter(f => f.status === 'enrolled').length,
        disenrolled: faces.filter(f => f.status === 'disenrolled').length,
        pending: faces.filter(f => f.status === 'pending').length,
        error: faces.filter(f => f.status === 'error').length,
    };

    return (
        <div className="faces-page">
            {/* Header */}
            <header className="page-header">
                <div className="header-content">
                    <div>
                        <h1>Face Management</h1>
                        <p>Manage enrolled faces and their recognition status</p>
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
                        <button onClick={() => navigate('/attendance')} className="btn-secondary">
                            <Calendar size={18} />
                            Attendance
                        </button>
                        <button onClick={handleLogout} className="btn-secondary logout-btn">
                            <LogOut size={18} />
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            {/* Statistics */}
            <div className="stats-grid">
                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(200, 90%, 55%), hsl(220, 90%, 65%))' }}>
                        <Users size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.total}</div>
                        <div className="stat-label">Total Faces</div>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(142, 76%, 45%), hsl(162, 76%, 55%))' }}>
                        <UserCheck size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.enrolled}</div>
                        <div className="stat-label">Enrolled</div>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(0, 0%, 50%), hsl(0, 0%, 60%))' }}>
                        <UserX size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.disenrolled}</div>
                        <div className="stat-label">Disenrolled</div>
                    </div>
                </div>

                <div className="stat-card glass">
                    <div className="stat-icon" style={{ background: 'linear-gradient(135deg, hsl(0, 84%, 60%), hsl(20, 84%, 70%))' }}>
                        <AlertCircle size={24} />
                    </div>
                    <div className="stat-content">
                        <div className="stat-value">{stats.pending + stats.error}</div>
                        <div className="stat-label">Pending/Error</div>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="controls-section">
                <div className="search-filter-group">
                    <input
                        type="text"
                        placeholder="Search by name or ID..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />

                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="status-filter"
                    >
                        <option value="all">All Status</option>
                        <option value="enrolled">Enrolled</option>
                        <option value="disenrolled">Disenrolled</option>
                        <option value="pending">Pending</option>
                        <option value="error">Error</option>
                    </select>
                </div>

                <button onClick={() => setShowEnrollModal(true)} className="btn-primary">
                    <UserPlus size={18} />
                    Add New Face
                </button>
            </div>

            {/* Faces Grid */}
            <div className="faces-content">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner"></div>
                        <p>Loading faces...</p>
                    </div>
                ) : filteredFaces.length === 0 ? (
                    <div className="empty-state">
                        <Users size={64} strokeWidth={1} />
                        <h3>No faces found</h3>
                        <p>
                            {searchTerm || statusFilter !== 'all'
                                ? 'Try adjusting your search or filter'
                                : 'Get started by adding a new face'}
                        </p>
                    </div>
                ) : (
                    <div className="faces-grid">
                        {filteredFaces.map((face) => (
                            <FaceCard key={face.face_uuid || face.img_id} face={face} onUpdate={loadFaces} />
                        ))}
                    </div>
                )}
            </div>

            {/* Enroll Modal */}
            {showEnrollModal && (
                <EnrollFaceModal
                    onClose={() => setShowEnrollModal(false)}
                    onSuccess={() => {
                        setShowEnrollModal(false);
                        loadFaces();
                    }}
                />
            )}
        </div>
    );
};
