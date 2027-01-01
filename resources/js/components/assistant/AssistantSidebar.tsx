import { Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    FileText,
    PanelLeftClose,
    Settings,
    Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Brand } from '@/components/ui/Brand';
import { CreditsDialog } from '@/components/ui/CreditsDialog';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { assistant, dashboard, login } from '@/routes';
import type { Brief } from '@/types/models';

type AssistantSidebarProps = {
    briefs: Brief[];
    activeBriefId: string | null;
    onCreateBrief?: () => void;
    onCollapse: () => void;
};

export function AssistantSidebar({
    briefs,
    activeBriefId,
    onCreateBrief,
    onCollapse,
}: AssistantSidebarProps) {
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

                {onCreateBrief ? (
                    <button
                        type="button"
                        onClick={onCreateBrief}
                        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-base-turquoise px-4 text-small font-medium text-base-turquoise transition-colors hover:bg-base-turquoise/10 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                    >
                        <Sparkles
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Brief Baru
                    </button>
                ) : (
                    <Link
                        href={assistant.url()}
                        className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm border border-base-turquoise px-4 text-small font-medium text-base-turquoise transition-colors hover:bg-base-turquoise/10 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                    >
                        <Sparkles
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Brief Baru
                    </Link>
                )}

                <p className="mt-6 mb-3 text-caption font-medium tracking-wide text-text-muted uppercase">
                    Riwayat Brief
                </p>

                <nav aria-label="Riwayat brief" className="flex flex-col gap-1">
                    {briefs.map((brief) => {
                        const active = brief.id === activeBriefId;

                        return (
                            <Link
                                key={brief.id}
                                href={assistant.url(brief.id)}
                                aria-current={active ? 'page' : undefined}
                                className={cn(
                                    'flex h-9 items-center gap-2 rounded-sm px-3 text-caption transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none',
                                    active
                                        ? 'bg-surface-overlay text-text-primary'
                                        : 'text-text-secondary hover:bg-surface-raised hover:text-text-primary',
                                )}
                            >
                                <FileText
                                    aria-hidden="true"
                                    className="size-4 shrink-0"
                                    strokeWidth={1.75}
                                />
                                <span className="truncate">{brief.title}</span>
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
