import { Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    ArrowUpRight,
    FileText,
    Folder,
    MessageSquare,
    PanelLeftClose,
    Settings,
    SquareKanban,
    WalletCards,
} from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Brand } from '@/components/ui/Brand';
import { CreditsDialog } from '@/components/ui/CreditsDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import {
    dashboard,
    login,
    project as projectRoute,
    room as roomRoute,
} from '@/routes';
import type { AppUser, Project, Room } from '@/types/models';

type ProjectSidebarProps = {
    project: Project;
    otherProjects: Project[];
    room: Room | null;
    counterpart: AppUser;
    onCollapse: () => void;
};

const menuItemClassName =
    'flex items-center gap-2 rounded-sm px-2 py-1.5 text-left text-small transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none';

const disabledItemClassName =
    'flex w-full cursor-not-allowed items-center gap-2 rounded-sm px-2 py-1.5 text-left text-small text-text-muted opacity-60';

function getCounterpartLabel(user: AppUser): string {
    return (
        user.preferredName.trim() || user.fullName.trim().split(/\s+/)[0] || ''
    );
}

export function ProjectSidebar({
    project,
    otherProjects,
    room,
    counterpart,
    onCollapse,
}: ProjectSidebarProps) {
    const { user, logout } = useAuth();
    const [creditsOpen, setCreditsOpen] = useState(false);

    if (!user) {
        return null;
    }

    const chatHref = room ? roomRoute.url(room.id) : null;
    const contractHref = room ? `${roomRoute.url(room.id)}?tab=kontrak` : null;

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

                <p className="mt-5 mb-2 px-2 text-caption font-medium tracking-wide text-text-muted uppercase">
                    Menu Proyek
                </p>

                <nav aria-label="Menu proyek" className="flex flex-col gap-1">
                    <Link
                        href={projectRoute.url(project.id)}
                        aria-current="page"
                        className={cn(
                            menuItemClassName,
                            'bg-surface-overlay text-text-primary',
                        )}
                    >
                        <SquareKanban
                            aria-hidden="true"
                            className="size-4 shrink-0 text-base-turquoise"
                            strokeWidth={1.75}
                        />
                        Kanban Board
                    </Link>

                    {chatHref ? (
                        <Link
                            href={chatHref}
                            className={cn(
                                menuItemClassName,
                                'gap-1.5 pr-1.5 text-text-secondary hover:bg-surface-raised hover:text-text-primary',
                            )}
                        >
                            <MessageSquare
                                aria-hidden="true"
                                className="size-4 shrink-0"
                                strokeWidth={1.75}
                            />
                            <span className="min-w-0 flex-1 truncate">
                                Chat Room ({getCounterpartLabel(counterpart)})
                            </span>
                            <ArrowUpRight
                                aria-hidden="true"
                                className="size-3.5 shrink-0"
                            />
                        </Link>
                    ) : (
                        <button
                            type="button"
                            disabled
                            className={disabledItemClassName}
                        >
                            <MessageSquare
                                aria-hidden="true"
                                className="size-4 shrink-0"
                                strokeWidth={1.75}
                            />
                            Chat Room
                        </button>
                    )}

                    {contractHref ? (
                        <Link
                            href={contractHref}
                            className={cn(
                                menuItemClassName,
                                'text-text-secondary hover:bg-surface-raised hover:text-text-primary',
                            )}
                        >
                            <FileText
                                aria-hidden="true"
                                className="size-4 shrink-0"
                                strokeWidth={1.75}
                            />
                            PRD &amp; Kontrak
                        </Link>
                    ) : (
                        <button
                            type="button"
                            disabled
                            className={disabledItemClassName}
                        >
                            <FileText
                                aria-hidden="true"
                                className="size-4 shrink-0"
                                strokeWidth={1.75}
                            />
                            PRD &amp; Kontrak
                        </button>
                    )}

                    <button
                        type="button"
                        disabled
                        className={disabledItemClassName}
                    >
                        <WalletCards
                            aria-hidden="true"
                            className="size-4 shrink-0"
                            strokeWidth={1.75}
                        />
                        Tagihan &amp; Escrow
                    </button>
                </nav>

                <p className="mt-8 mb-2 px-2 text-caption font-medium tracking-wide text-text-muted uppercase">
                    Proyek Lainnya
                </p>

                {otherProjects.length > 0 ? (
                    <nav
                        aria-label="Proyek lainnya"
                        className="flex flex-col gap-1"
                    >
                        {otherProjects.map((item) => (
                            <Link
                                key={item.id}
                                href={projectRoute.url(item.id)}
                                title={item.title}
                                className={cn(
                                    menuItemClassName,
                                    'text-text-secondary hover:bg-surface-raised hover:text-text-primary',
                                )}
                            >
                                <Folder
                                    aria-hidden="true"
                                    className="size-4 shrink-0"
                                    strokeWidth={1.75}
                                />
                                <span className="truncate">{item.title}</span>
                            </Link>
                        ))}
                    </nav>
                ) : (
                    <p className="px-3 text-caption text-text-muted">
                        Belum ada proyek lain.
                    </p>
                )}
            </div>

            <footer className="flex shrink-0 items-center gap-1 border-t border-border-default px-4 py-4">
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
