import { supabase } from '../lib/supabaseClient';
import { AuthResponse } from '../types/face.types';

export const authService = {
    async login(email: string, password: string): Promise<AuthResponse> {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;
        if (!data.session) throw new Error('No session returned');

        return {
            access_token: data.session.access_token,
            token_type: data.session.token_type,
            expires_in: data.session.expires_in,
            refresh_token: data.session.refresh_token,
            user: {
                id: data.user.id,
                email: data.user.email || '',
                role: data.user.role || 'authenticated'
            }
        };
    },

    async logout(): Promise<void> {
        await supabase.auth.signOut();
    },

    async getToken(): Promise<string | null> {
        const { data: { session } } = await supabase.auth.getSession();
        return session?.access_token ?? null;
    },

    async isAuthenticated(): Promise<boolean> {
        const { data: { session } } = await supabase.auth.getSession();
        return !!session;
    }
};
