import React, { useState } from 'react';
import { Face } from '../types/face.types';
import { faceService } from '../services/face.service';
import { showToast } from '../utils/notifications';
import { ReenrollModal } from './ReenrollModal';
import { UserX, RotateCw, User } from 'lucide-react';
import './FaceCard.css';

interface FaceCardProps {
    face: Face;
    onUpdate: () => void;
}

export const FaceCard: React.FC<FaceCardProps> = ({ face, onUpdate }) => {
    const [showDisenrollConfirm, setShowDisenrollConfirm] = useState(false);
    const [showReenrollModal, setShowReenrollModal] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleDisenroll = async () => {
        setLoading(true);
        try {
            const result = await faceService.disenrollFace(face.face_uuid);
            if (result.success) {
                showToast('Face disenrolled successfully', 'success');
                onUpdate();
            } else {
                showToast(result.error || 'Failed to disenroll face', 'error');
            }
        } catch (error: any) {
            console.error('Disenroll error:', error);
            showToast('Failed to disenroll face', 'error');
        } finally {
            setLoading(false);
            setShowDisenrollConfirm(false);
        }
    };

    const getStatusClass = (status: string) => {
        return `status-badge status-${status}`;
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <>
            <div className="face-card glass">
                <div className="face-image-container">
                    {face.image_url ? (
                        <img
                            src={
                                face.image_url.startsWith('http')
                                    ? face.image_url
                                    : `${import.meta.env.VITE_SUPABASE_URL}${face.image_url}`
                            }
                            alt={face.usr_name}
                            className="face-image"
                        />
                    ) : (
                        <div className="face-placeholder">
                            <User size={48} strokeWidth={1.5} />
                        </div>
                    )}
                    <div className={getStatusClass(face.status)}>
                        {face.status}
                    </div>
                </div>

                <div className="face-info">
                    <h3 className="face-name">{face.usr_name}</h3>
                    <p className="face-id">ID: {face.usr_id}</p>

                    <div className="face-meta">
                        <div className="meta-item">
                            <span className="meta-label">UUID:</span>
                            <span className="meta-value" title={face.face_uuid || 'N/A'}>
                                {face.face_uuid ? `${face.face_uuid.slice(0, 8)}...` : 'N/A'}
                            </span>
                        </div>
                        <div className="meta-item">
                            <span className="meta-label">Updated:</span>
                            <span className="meta-value">{formatDate(face.updated_at)}</span>
                        </div>
                    </div>

                    {face.status === 'error' && face.error_message && (
                        <div className="error-message">
                            <span>⚠️ {face.error_message}</span>
                        </div>
                    )}
                </div>

                <div className="face-actions">
                    {face.status === 'enrolled' && (
                        <button
                            onClick={() => setShowDisenrollConfirm(true)}
                            className="btn-danger"
                            disabled={loading}
                        >
                            <UserX size={16} />
                            Disenroll
                        </button>
                    )}

                    {face.status === 'disenrolled' && (
                        <button
                            onClick={() => setShowReenrollModal(true)}
                            className="btn-success"
                            disabled={loading}
                        >
                            <RotateCw size={16} />
                            Re-enroll
                        </button>
                    )}
                </div>
            </div>

            {/* Disenroll Confirmation Modal */}
            {showDisenrollConfirm && (
                <div className="modal-overlay" onClick={() => setShowDisenrollConfirm(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '450px' }}>
                        <h2>Confirm Disenrollment</h2>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 'var(--spacing-lg)' }}>
                            Are you sure you want to disenroll <strong>{face.usr_name}</strong>?
                            This will remove them from active recognition.
                        </p>
                        <div style={{ display: 'flex', gap: 'var(--spacing-md)', justifyContent: 'flex-end' }}>
                            <button
                                onClick={() => setShowDisenrollConfirm(false)}
                                className="btn-secondary"
                                disabled={loading}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleDisenroll}
                                className="btn-danger"
                                disabled={loading}
                            >
                                {loading ? 'Disenrolling...' : 'Disenroll'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Reenroll Modal */}
            {showReenrollModal && (
                <ReenrollModal
                    face={face}
                    onClose={() => setShowReenrollModal(false)}
                    onSuccess={() => {
                        setShowReenrollModal(false);
                        onUpdate();
                    }}
                />
            )}
        </>
    );
};
