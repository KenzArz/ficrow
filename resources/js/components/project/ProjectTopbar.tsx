import { router } from '@inertiajs/react';
import { Eye, MoreVertical, PanelLeftOpen, Pencil } from 'lucide-react';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';
import {
    dashboard,
    projects as projectsRoute,
    room as roomRoute,
} from '@/routes';
import type { Project, ProjectStatus, Room } from '@/types/models';

const statusDotClasses: Record<ProjectStatus, string> = {
    Berjalan: 'bg-base-turquoise',
    Negosiasi: 'bg-neutral-400',
    'Menunggu DP': 'bg-semantic-info-base',
    'Menunggu Pelunasan': 'bg-semantic-warning-base',
    'Menunggu Review': 'bg-semantic-warning-base',
    Revisi: 'bg-semantic-error-base',
    Selesai: 'bg-semantic-success-base',
};

type ProjectTopbarProps = {
    project: Project;
    canEdit: boolean;
    isSidebarCollapsed: boolean;
    room: Room | null;
    onExpandSidebar: () => void;
    onOpenAiRecommendation: () => void;
};

export function ProjectTopbar({
    project,
    canEdit,
    isSidebarCollapsed,
    room,
    onExpandSidebar,
    onOpenAiRecommendation,
}: ProjectTopbarProps) {
    const menuItems = [
        {
            label: 'Rekomendasi AI',
            onSelect: onOpenAiRecommendation,
        },
        ...(room
            ? [
                  {
                      label: 'Buka Chat Room',
                      onSelect: () => router.visit(roomRoute.url(room.id)),
                  },
              ]
            : []),
        {
            label: 'Daftar Proyek',
            onSelect: () => router.visit(projectsRoute.url()),
        },
        {
            label: 'Dashboard',
            onSelect: () => router.visit(dashboard.url()),
        },
    ];

    return (
        <header className="flex h-workspace-header shrink-0 items-center justify-between gap-4 border-b border-border-default px-6">
            <div className="flex min-w-0 items-center gap-3">
                {isSidebarCollapsed && (
                    <IconButton
                        aria-label="Buka sidebar"
                        size="sm"
                        onClick={onExpandSidebar}
                    >
                        <PanelLeftOpen
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                    </IconButton>
                )}
                <h1 className="truncate text-body font-semibold text-text-primary">
                    {project.title}
                </h1>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-caption text-text-secondary">
                    <span
                        aria-hidden="true"
                        className={cn(
                            'size-2 rounded-pill',
                            statusDotClasses[project.status],
                        )}
                    />
                    {project.status}
                </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-caption text-text-secondary">
                    {canEdit ? (
                        <Pencil
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    ) : (
                        <Eye
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    )}
                    {canEdit ? 'Mengedit' : 'Hanya lihat'}
                </span>

                <DropdownMenu
                    label="Menu proyek"
                    align="end"
                    triggerClassName="size-8 justify-center text-text-primary hover:bg-surface-raised hover:opacity-100"
                    trigger={
                        <MoreVertical
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                    }
                    items={menuItems}
                />
            </div>
        </header>
    );
}
