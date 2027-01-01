import { Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    MessageSquare,
    PanelLeftClose,
    Settings,
} from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Brand } from '@/components/ui/Brand';
import { CountBadge } from '@/components/ui/CountBadge';
import { CreditsDialog } from '@/components/ui/CreditsDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { dashboard, login, room as roomRoute } from '@/routes';
import type { AppUser, Room } from '@/types/models';

type RoomSidebarProps = {
    rooms: Room[];
    usersById: Map<string, AppUser>;
    activeRoomId: string;
    onCollapse: () => void;
};

export function RoomSidebar({
    rooms,
    usersById,
    activeRoomId,
    onCollapse,
}: RoomSidebarProps) {
    const { user, logout } = useAuth();
    const [creditsOpen, setCreditsOpen] = useState(false);

    if (!user) {
        return null;
    }

    return (
        <div className="flex h-full min-h-0 flex-col">
            <header className="flex h-workspace-header shrink-0 items-center justify-between border-b border-border-default px-4">
                <Brand size="sidebar" />
                <IconButton
                    aria-label="Lipat sidebar"
                    size="sm"
                    onClick={onCollapse}
                >
                    <PanelLeftClose
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.75}
                    />
                </IconButton>
            </header>

            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-6 pb-4">
                <Link
                    href={dashboard.url()}
                    className="inline-flex items-center gap-2 self-start rounded-sm text-small font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    Dashboard
                </Link>

                <p className="mt-6 mb-3 text-caption font-medium tracking-wide text-text-muted uppercase">
                    Daftar Room / Chat
                </p>

                <nav aria-label="Daftar room" className="flex flex-col gap-1">
                    {rooms.map((room) => {
                        const counterpartId =
                            user.role === 'Klien'
                                ? room.freelancerId
                                : room.clientId;
                        const counterpart = usersById.get(counterpartId);

                        if (!counterpart) {
                            return null;
                        }

                        const active = room.id === activeRoomId;

                        return (
                            <Link
                                key={room.id}
                                href={roomRoute.url(room.id)}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex items-start gap-3 rounded-sm px-3 py-2.5 transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                                    active
                                        ? 'bg-surface-overlay text-text-primary'
                                        : 'text-text-secondary hover:bg-surface-raised hover:text-text-primary',
                                )}
                            >
                                <MessageSquare
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0"
                                    strokeWidth={1.75}
                                />
                                <span className="min-w-0 flex-1">
                                    <span className="flex items-center gap-2">
                                        <span className="truncate text-small font-medium text-text-primary">
                                            {counterpart.fullName}
                                        </span>
                                        {room.unreadCount > 0 && (
                                            <>
                                                <CountBadge
                                                    tone="turquoise"
                                                    className="ml-auto shrink-0"
                                                >
                                                    {room.unreadCount}
                                                </CountBadge>
                                                <span className="sr-only">
                                                    , {room.unreadCount} pesan
                                                    belum dibaca
                                                </span>
                                            </>
                                        )}
                                    </span>
                                    <span className="block truncate text-caption text-text-secondary">
                                        {room.projectTitle}
                                    </span>
                                </span>
                            </Link>
                        );
                    })}
                </nav>
            </div>

            <footer className="flex shrink-0 items-center gap-1 border-t border-border-default px-4 py-5">
                <DropdownMenu
                    label="Menu profil"
                    side="top"
                    align="start"
                    className="min-w-0 flex-1"
                    triggerClassName="w-full min-w-0 justify-start gap-2.5 rounded-sm p-0.5 text-left hover:opacity-100 hover:bg-surface-raised"
                    trigger={
                        <>
                            <Avatar
                                src={user.avatarUrl}
                                alt=""
                                name={user.fullName}
                                size="sm"
                            />
                            <span className="flex min-w-0 flex-1 flex-col text-left">
                                <span className="truncate text-small font-medium text-text-primary">
                                    {user.fullName}
                                </span>
                                <span className="text-caption text-text-secondary">
                                    {user.role}
                                </span>
                            </span>
                        </>
                    }
                    items={[
                        {
                            label: 'Ganti peran',
                            onSelect: () => router.visit(login.url()),
                        },
                        {
                            label: 'Keluar',
                            onSelect: () => {
                                void logout().then(() =>
                                    router.visit(login.url()),
                                );
                            },
                        },
                        {
                            label: 'Kredit foto',
                            onSelect: () => setCreditsOpen(true),
                        },
                    ]}
                />
                <IconButton aria-label="Pengaturan" size="sm" disabled>
                    <Settings
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.75}
                    />
                </IconButton>
            </footer>

            <CreditsDialog
                open={creditsOpen}
                onClose={() => setCreditsOpen(false)}
            />
        </div>
    );
}
