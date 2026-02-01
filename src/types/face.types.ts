export interface Face {
    img_id: number;
    face_uuid: string;
    usr_id: string;
    usr_name: string;
    img_path?: string;
    image_url?: string;
    img_b64?: string;
    status: 'pending' | 'enrolled' | 'disenrolled' | 'error';
    error_message?: string | null;
    created_at: string;
    updated_at: string;
}

export interface EnrollFaceRequest {
    usr_name: string;
    usr_id: string;
    img_b64: string;
}

export interface EnrollFaceResponse {
    status: string;
    message: string;
    img_id: number;
    face_uuid: string;
}

export interface DisenrollFaceRequest {
    p_face_uuid: string;
}

export interface DisenrollFaceResponse {
    success: boolean;
    message?: string;
    error?: string;
    face_uuid: string;
}

export interface ReenrollFaceRequest {
    p_face_uuid: string;
    p_img_b64: string;
}

export interface ReenrollFaceResponse {
    status: string;
    message: string;
    face_uuid: string;
    img_id: number;
}

export interface AuthResponse {
    access_token: string;
    token_type: string;
    expires_in: number;
    refresh_token: string;
    user: {
        id: string;
        email: string;
        role: string;
    };
}

export interface User {
    id: string;
    email: string;
    role: string;
}
