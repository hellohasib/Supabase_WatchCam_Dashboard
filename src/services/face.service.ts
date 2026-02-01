import axios from '../lib/axiosClient';
import { ENDPOINTS } from '../config/api';
import {
    Face,
    EnrollFaceRequest,
    EnrollFaceResponse,
    DisenrollFaceRequest,
    DisenrollFaceResponse,
    ReenrollFaceRequest,
    ReenrollFaceResponse
} from '../types/face.types';

export const faceService = {
    async getAllFaces(): Promise<Face[]> {
        const fields = 'img_id,face_uuid,usr_id,usr_name,image_url,status,error_message,created_at,updated_at';
        const response = await axios.get<Face[]>(`${ENDPOINTS.FACE.QUERY}?select=${fields}`);
        return response.data;
    },

    async getFaceByUuid(faceUuid: string): Promise<Face | null> {
        const fields = 'img_id,face_uuid,usr_id,usr_name,image_url,status,error_message,created_at,updated_at';
        const response = await axios.get<Face[]>(
            `${ENDPOINTS.FACE.QUERY}?face_uuid=eq.${faceUuid}&select=${fields}`
        );
        return response.data.length > 0 ? response.data[0] : null;
    },

    async enrollFace(data: EnrollFaceRequest): Promise<EnrollFaceResponse> {
        const response = await axios.post<EnrollFaceResponse>(ENDPOINTS.FACE.ENROLL, data);
        return response.data;
    },

    async disenrollFace(faceUuid: string): Promise<DisenrollFaceResponse> {
        const request: DisenrollFaceRequest = { p_face_uuid: faceUuid };
        const response = await axios.post<DisenrollFaceResponse>(ENDPOINTS.FACE.DISENROLL, request);
        return response.data;
    },

    async reenrollFace(faceUuid: string, imageB64: string): Promise<ReenrollFaceResponse> {
        const request: ReenrollFaceRequest = {
            p_face_uuid: faceUuid,
            p_img_b64: imageB64
        };
        const response = await axios.post<ReenrollFaceResponse>(ENDPOINTS.FACE.REENROLL, request);
        return response.data;
    }
};
