import React, { useState, useEffect } from 'react';
import { Face } from '../types/face.types';
import { faceService } from '../services/face.service';
import { showToast } from '../utils/notifications';
import { fileToBase64, validateImageFile } from '../utils/imageUtils';
import { X, Upload } from 'lucide-react';
import './ReenrollModal.css';

interface ReenrollModalProps {
    face: Face;
    onClose: () => void;
    onSuccess: () => void;
}

export const ReenrollModal: React.FC<ReenrollModalProps> = ({ face, onClose, onSuccess }) => {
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

    useEffect(() => {
        const loadExistingImage = async () => {
            if (face.image_url) {
                try {
                    setLoading(true);
                    const imageUrl = face.image_url.startsWith('http')
                        ? face.image_url
                        : `${import.meta.env.VITE_SUPABASE_URL}${face.image_url}`;

                    const response = await fetch(imageUrl);
                    const blob = await response.blob();
                    const file = new File([blob], "existing-image.jpg", { type: blob.type });

                    setImage(file);
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        setImagePreview(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                } catch (error) {
                    console.error('Failed to load existing image:', error);
                    // Don't show error toast here to avoid annoying user if image fails silently
                } finally {
                    setLoading(false);
                }
            }
        };

        loadExistingImage();
    }, [face.image_url]);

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

        if (!image) {
            showToast('Please select an image', 'error');
            return;
        }

        setLoading(true);
        try {
            const imageB64 = await fileToBase64(image);
            const result = await faceService.reenrollFace(face.face_uuid, imageB64);

            if (result.status === 'ok') {
                showToast('Face re-enrolled successfully!', 'success');
                onSuccess();
            } else {
                showToast(result.message || 'Failed to re-enroll face', 'error');
            }
        } catch (error: any) {
            console.error('Re-enroll error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to re-enroll face';
            showToast(errorMessage, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content reenroll-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Re-enroll Face</h2>
                    <button onClick={onClose} className="close-button" disabled={loading}>
                        <X size={24} />
                    </button>
                </div>

                <div className="face-info-box">
                    <div className="info-row">
                        <span className="info-label">Name:</span>
                        <span className="info-value">{face.usr_name}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">User ID:</span>
                        <span className="info-value">{face.usr_id}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">UUID:</span>
                        <span className="info-value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                            {face.face_uuid}
                        </span>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="reenroll-form">
                    <div className="form-group">
                        <label>New Face Image*</label>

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
                            className="btn-success"
                            disabled={loading}
                        >
                            {loading ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <div className="spinner" style={{ width: '16px', height: '16px', borderTopColor: 'white' }}></div>
                                    Re-enrolling...
                                </span>
                            ) : (
                                'Re-enroll Face'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
