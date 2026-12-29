import type { ReactNode } from 'react';
import Navbar from '@/layouts/Navbar';

type MainLayoutProps = {
    children: ReactNode;
    avatarUrl?: string;
    avatarName?: string;
    notificationCount?: number;
    chatCount?: number;
    onSwitchRole?: () => void;
    onLogout?: () => void;
};

export default function MainLayout({
    children,
    ...navbarProps
}: MainLayoutProps) {
    return (
        <div className="min-h-screen bg-surface-page text-text-primary">
            <Navbar {...navbarProps} />
            <main className="mx-auto w-full max-w-page px-page-x">
                {children}
            </main>
        </div>
    );
}
