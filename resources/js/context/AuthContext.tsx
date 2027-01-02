import { router } from '@inertiajs/react';
import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiJson, isBrowserRuntime } from '@/lib/http';
import { login } from '@/routes';
import type { AppUser, UserRole } from '@/types/models';

type AuthContextValue = {
    user: AppUser | null;
    isHydrated: boolean;
    login: (user: AppUser) => Promise<boolean>;
    loginWithCredentials: (
        email: string,
        password: string,
    ) => Promise<{ ok: boolean; error?: string }>;
    registerAccount: (input: {
        fullName: string;
        role: UserRole;
        email: string;
        password: string;
        passwordConfirmation: string;
    }) => Promise<{ ok: boolean; error?: string }>;
    logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AppUser | null>(null);
    const [isHydrated, setIsHydrated] = useState(false);

    useEffect(() => {
        if (!isBrowserRuntime()) {
            setIsHydrated(true);

            return;
        }

        let active = true;

        void apiJson<{ user: AppUser | null }>('/api/me').then((result) => {
            if (!active) {
                return;
            }

            setUser(result.ok && result.data ? result.data.user : null);
            setIsHydrated(true);
        });

        return () => {
            active = false;
        };
    }, []);

    async function handleLogin(nextUser: AppUser): Promise<boolean> {
        if (!isBrowserRuntime()) {
            setUser(nextUser);

            return true;
        }

        const result = await apiJson<{ user: AppUser }>('/login', {
            method: 'POST',
            body: { user_id: nextUser.id },
        });

        if (result.ok && result.data?.user) {
            setUser(result.data.user);

            return true;
        }

        return false;
    }

    async function handleLoginWithCredentials(
        email: string,
        password: string,
    ): Promise<{ ok: boolean; error?: string }> {
        const result = await apiJson<{
            user?: AppUser;
            message?: string;
        }>('/login', {
            method: 'POST',
            body: { email, password, remember: true },
        });

        if (result.ok && result.data?.user) {
            setUser(result.data.user);

            return { ok: true };
        }

        return {
            ok: false,
            error: result.data?.message ?? 'Email atau kata sandi tidak valid.',
        };
    }

    async function handleRegisterAccount(input: {
        fullName: string;
        role: UserRole;
        email: string;
        password: string;
        passwordConfirmation: string;
    }): Promise<{ ok: boolean; error?: string }> {
        const result = await apiJson<{
            user?: AppUser;
            message?: string;
        }>('/register', {
            method: 'POST',
            body: {
                full_name: input.fullName,
                role: input.role,
                email: input.email,
                password: input.password,
                password_confirmation: input.passwordConfirmation,
            },
        });

        if (result.ok && result.data?.user) {
            setUser(result.data.user);

            return { ok: true };
        }

        return {
            ok: false,
            error: result.data?.message ?? 'Pendaftaran akun gagal.',
        };
    }

    async function handleLogout(): Promise<void> {
        if (isBrowserRuntime()) {
            await apiJson('/logout', { method: 'POST' });
        }

        setUser(null);
    }

    return (
        <AuthContext
            value={{
                user,
                isHydrated,
                login: handleLogin,
                loginWithCredentials: handleLoginWithCredentials,
                registerAccount: handleRegisterAccount,
                logout: handleLogout,
            }}
        >
            {children}
        </AuthContext>
    );
}

export function useAuth(): AuthContextValue {
    const context = use(AuthContext);

    if (!context) {
        throw new Error('useAuth harus dipakai di dalam AuthProvider.');
    }

    return context;
}

export function useRequireAuth(): AppUser | null {
    const { user, isHydrated } = useAuth();

    useEffect(() => {
        if (isHydrated && !user) {
            router.visit(login.url(), { replace: true });
        }
    }, [isHydrated, user]);

    return user;
}
