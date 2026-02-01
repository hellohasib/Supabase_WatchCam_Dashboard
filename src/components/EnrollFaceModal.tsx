import React, { useState } from 'react';
import { faceService } from '../services/face.service';
import { showToast } from '../utils/notifications';
import { fileToBase64, validateImageFile } from '../utils/imageUtils';
import { X, Upload, Image as ImageIcon } from 'lucide-react';
import './EnrollFaceModal.css';

interface EnrollFaceModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export const EnrollFaceModal: React.FC<EnrollFaceModalProps> = ({ onClose, onSuccess }) => {
    const [name, setName] = useState('');
    const [userId, setUserId] = useState('');
    const [image, setImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [dragActive, setDragActive] = useState(false);

    const handleImageChange = (file: File) => {
        const validation = validateImageFile(file);
        if (!validation.valid) {
            showToast(validation.error || 'Invalid image', 'error');
            return;
        }

        setImage(file);
        const reader = new FileReader();
        reader.onloadend = () => {
            setImagePreview(reader.result as string);
        };
        reader.readAsDataURL(file);
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleImageChange(e.dataTransfer.files[0]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!name.trim() || !userId.trim() || !image) {
            showToast('Please fill in all fields and select an image', 'error');
            return;
        }

        setLoading(true);
        try {
            const imageB64 = await fileToBase64(image);
            await faceService.enrollFace({
                usr_name: name.trim(),
                usr_id: userId.trim(),
                img_b64: imageB64
            });

            showToast('Face enrolled successfully!', 'success');
            onSuccess();
        } catch (error: any) {
            console.error('Enroll error:', error);
            const errorMessage = error.response?.data?.error || error.response?.data?.message || 'Failed to enroll face';
            showToast(errorMessage, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content enroll-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Enroll New Face</h2>
                    <button onClick={onClose} className="close-button" disabled={loading}>
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="enroll-form">
                    <div className="form-group">
                        <label htmlFor="name">Full Name*</label>
                        <input
                            id="name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Enter full name"
                            disabled={loading}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="userId">User ID*</label>
                        <input
                            id="userId"
                            type="text"
                            value={userId}
                            onChange={(e) => setUserId(e.target.value)}
                            placeholder="Enter user/employee ID"
                            disabled={loading}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Face Image*</label>

                        {!imagePreview ? (
                            <div
                                className={`upload-area ${dragActive ? 'drag-active' : ''}`}
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                            >
                                <Upload size={48} strokeWidth={1.5} />
                                <p>Drag and drop an image here</p>
                                <p className="upload-hint">or</p>
                                <label htmlFor="file-input" className="upload-button">
                                    Choose File
                                </label>
                                <input
                                    id="file-input"
                                    type="file"
                                    accept="image/jpeg,image/jpg,image/png"
                                    onChange={(e) => e.target.files && handleImageChange(e.target.files[0])}
                                    style={{ display: 'none' }}
                                    disabled={loading}
                                />
                                <p className="upload-requirements">JPEG or PNG, max 5MB</p>
                            </div>
                        ) : (
                            <div className="image-preview-container">
                                <img src={imagePreview} alt="Preview" className="image-preview" />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setImage(null);
                                        setImagePreview(null);
                                    }}
                                    className="remove-image-button"
                                    disabled={loading}
                                >
                                    <X size={16} />
                                    Remove
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="modal-actions">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-secondary"
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn-primary"
                            disabled={loading}
                        >
                            {loading ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
                                    Enrolling...
                                </span>
                            ) : (
                                'Enroll Face'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
