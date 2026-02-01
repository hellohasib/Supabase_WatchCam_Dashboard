export const API_CONFIG = {
    BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://192.168.88.253',
    PORT: import.meta.env.VITE_API_PORT || '54321',
    get AUTH_URL() {
        return `${this.BASE_URL}:${this.PORT}/auth/v1`;
    },
    get REST_URL() {
        return `${this.BASE_URL}:${this.PORT}/rest/v1`;
    }
};

export const ENDPOINTS = {
    AUTH: {
        TOKEN: `${API_CONFIG.AUTH_URL}/token`,
    },
    FACE: {
        QUERY: `${API_CONFIG.REST_URL}/face`,
        ENROLL: `${API_CONFIG.REST_URL}/rpc/enroll_face`,
        DISENROLL: `${API_CONFIG.REST_URL}/rpc/disenroll_face`,
        REENROLL: `${API_CONFIG.REST_URL}/rpc/reenroll_face`,
    },
};
