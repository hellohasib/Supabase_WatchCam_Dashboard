import axios from 'axios';
import { supabase } from './supabaseClient';

// Create axios instance
const axiosClient = axios.create();

// Add request interceptor to automatically include Bearer token
axiosClient.interceptors.request.use(
    async (config) => {
        const { data: { session } } = await supabase.auth.getSession();
        const token = session?.access_token;

        if (token && config.headers) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add response interceptor for error handling
axiosClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid - could trigger logout here
            console.error('Unauthorized request - token may be expired');
        }
        return Promise.reject(error);
    }
);

export default axiosClient;
