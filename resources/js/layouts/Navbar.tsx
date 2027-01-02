import { Link, router, usePage } from '@inertiajs/react';
import { Bell, ChevronDown, MessagesSquare, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Brand } from '@/components/ui/Brand';
import { CountBadge } from '@/components/ui/CountBadge';
import { CreditsDialog } from '@/components/ui/CreditsDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { assistant, dashboard, jobs, login, projects } from '@/routes';
import { DEFAULT_BRIEF_ID } from '@/services/dataService';

type NavbarProps = {
    avatarUrl?: string;
    avatarName?: string;
    notificationCount?: number;
    chatCount?: number;
    onSwitchRole?: () => void;
    onLogout?: () => void;
};

export default function Navbar({
    avatarUrl,
    avatarName,
    notificationCount = 0,
    chatCount = 0,
    onSwitchRole,
    onLogout,
}: NavbarProps) {
    const { url } = usePage();
    const { user } = useAuth();
    const [creditsOpen, setCreditsOpen] = useState(false);
    const path = url.split('?')[0];
    const dashboardUrl = dashboard.url();
    const assistantBaseUrl = assistant.url();
    const assistantUrl =
        user?.role === 'Freelancer'
            ? assistantBaseUrl
            : assistant.url(DEFAULT_BRIEF_ID);
    const jobsUrl = jobs.url();
    const projectsUrl = projects.url();
    const loginUrl = login.url();

    const navItems = [
        {
            label: 'Dashboard',
            href: dashboardUrl,
            active: path === dashboardUrl,
            icon: null,
        },
        {
            label: 'Asisten',
            href: assistantUrl,
            active:
                path === assistantBaseUrl ||
                path.startsWith(`${assistantBaseUrl}/`),
            icon: (
                <Sparkles
                    aria-hidden="true"
                    className="size-6"
                    strokeWidth={1.75}
                />
            ),
        },
        {
            label: 'Lowongan',
            href: jobsUrl,
            active: path === jobsUrl || path.startsWith(`${jobsUrl}/`),
            icon: null,
        },
        {
            label: 'Proyek',
            href: projectsUrl,
            active: path === projectsUrl,
            icon: null,
        },
    ];

    const notificationLabel =
        notificationCount > 0
            ? `Notifikasi, ${notificationCount} baru`
            : 'Notifikasi';
    const chatLabel = chatCount > 0 ? `Chat, ${chatCount} baru` : 'Chat';

    return (
        <header className="h-navbar w-full border-b border-border-default bg-surface-page">
            <div className="mx-auto grid h-full max-w-page grid-cols-[1fr_auto_1fr] items-center px-page-x">
                <Link
                    href={dashboardUrl}
                    className="justify-self-start rounded-sm focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                >
                    <Brand />
                </Link>

                <nav
                    aria-label="Navigasi utama"
                    className="flex items-center gap-6"
                >
                    {navItems.map((item) => (
                        <Link
                            key={item.label}
                            href={item.href}
                            aria-current={item.active ? 'page' : undefined}
                            className={cn(
                                'flex items-center gap-2 rounded-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none',
                                'text-body-lg',
                                item.active
                                    ? 'text-base-turquoise'
                                    : 'text-text-primary hover:text-base-turquoise',
                            )}
                        >
                            {item.label}
                            {item.icon}
                        </Link>
                    ))}
                </nav>

                <div className="flex h-full items-center gap-4 justify-self-end">
                    <div className="flex items-center gap-1">
                        <IconButton
                            aria-label={notificationLabel}
                            className="relative"
                        >
                            <Bell
                                aria-hidden="true"
                                className="size-7"
                                strokeWidth={1.75}
                            />
                            {notificationCount > 0 && (
                                <CountBadge className="absolute top-0.5 right-1">
                                    {notificationCount}
                                </CountBadge>
                            )}
                        </IconButton>
                        <IconButton aria-label={chatLabel} className="relative">
                            <MessagesSquare
                                aria-hidden="true"
                                className="size-7"
                                strokeWidth={1.75}
                            />
                            {chatCount > 0 && (
                                <CountBadge className="absolute top-0.5 right-1">
                                    {chatCount}
                                </CountBadge>
                            )}
                        </IconButton>
                    </div>

                    <DropdownMenu
                        label="Menu pengguna"
                        className="h-full"
                        trigger={
                            <>
                                <Avatar
                                    src={avatarUrl}
                                    alt=""
                                    name={avatarName}
                                    size="md"
                                />
                                <ChevronDown
                                    aria-hidden="true"
                                    className="size-4"
                                    strokeWidth={2}
                                />
                            </>
                        }
                        items={[
                            {
                                label: 'Ganti peran',
                                onSelect:
                                    onSwitchRole ??
                                    (() => router.visit(loginUrl)),
                            },
                            {
                                label: 'Keluar',
                                onSelect:
                                    onLogout ?? (() => router.visit(loginUrl)),
                            },
                            {
                                label: 'Kredit foto',
                                onSelect: () => setCreditsOpen(true),
                            },
                        ]}
                    />
                </div>
            </div>
            <CreditsDialog
                open={creditsOpen}
                onClose={() => setCreditsOpen(false)}
            />
        </header>
    );
}
