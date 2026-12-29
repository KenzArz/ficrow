import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth, useRequireAuth } from '@/context/AuthContext';
import Navbar from '@/layouts/Navbar';
import { login } from '@/routes';
import { getOffers, getRooms } from '@/services/dataService';

type MainLayoutProps = {
    children: ReactNode;
};

export default function MainLayout({ children }: MainLayoutProps) {
    const user = useRequireAuth();
    const { logout } = useAuth();
    const [notificationCount, setNotificationCount] = useState(0);
    const [chatCount, setChatCount] = useState(0);

    useEffect(() => {
        if (!user) {
            return;
        }

        let active = true;

        void Promise.all([getOffers(), getRooms({ userId: user.id })]).then(
            ([offers, rooms]) => {
                if (!active) {
                    return;
                }

                setNotificationCount(
                    offers.filter(
                        (offer) =>
                            offer.status === 'Menunggu' &&
                            (offer.clientId === user.id ||
                                offer.freelancerId === user.id),
                    ).length,
                );
                setChatCount(
                    rooms.reduce((total, room) => total + room.unreadCount, 0),
                );
            },
        );

        return () => {
            active = false;
        };
    }, [user]);

    if (!user) {
        return null;
    }

    return (
        <div className="min-h-screen bg-surface-page text-text-primary">
            <Navbar
                avatarUrl={user.avatarUrl}
                avatarName={user.fullName}
                notificationCount={notificationCount}
                chatCount={chatCount}
                onSwitchRole={() => router.visit(login.url())}
                onLogout={() => {
                    logout();
                    router.visit(login.url());
                }}
            />
            <main className="mx-auto w-full max-w-page px-page-x">
                {children}
            </main>
        </div>
    );
}
