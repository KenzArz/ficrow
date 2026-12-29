import { router } from '@inertiajs/react';
import { createContext, use, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { login } from '@/routes';
import type { AppUser } from '@/types/models';

const STORAGE_KEY = 'ficrow.session';

type AuthContextValue = {
    user: AppUser | null;
    isHydrated: boolean;
    login: (user: AppUser) => void;
    logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AppUser | null {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);

        if (!stored) {
            return null;
        }

        const user = JSON.parse(stored) as Partial<AppUser>;

        if (
            typeof user.id === 'string' &&
            typeof user.fullName === 'string' &&
            typeof user.preferredName === 'string' &&
            (user.role === 'Klien' || user.role === 'Freelancer') &&
            typeof user.avatarUrl === 'string'
        ) {
            return user as AppUser;
        }
    } catch {
        return null;
    }

    return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AppUser | null>(null);
    const [isHydrated, setIsHydrated] = useState(false);

    useEffect(() => {
        setUser(readStoredUser());
        setIsHydrated(true);
    }, []);

    function handleLogin(nextUser: AppUser): void {
        setUser(nextUser);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    }

    function handleLogout(): void {
        setUser(null);
        window.localStorage.removeItem(STORAGE_KEY);
    }

    return (
        <AuthContext
            value={{
                user,
                isHydrated,
                login: handleLogin,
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
