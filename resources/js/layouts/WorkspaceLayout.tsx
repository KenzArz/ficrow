import type { ReactNode } from 'react';
import { useRequireAuth } from '@/context/AuthContext';

type WorkspaceLayoutProps = {
    sidebar?: ReactNode;
    children: ReactNode;
    panel?: ReactNode;
    isSidebarCollapsed?: boolean;
    isPanelCollapsed?: boolean;
    panelMode?: 'docked' | 'overlay';
};

export default function WorkspaceLayout({
    sidebar = null,
    children,
    panel = null,
    isSidebarCollapsed = false,
    isPanelCollapsed = false,
    panelMode = 'docked',
}: WorkspaceLayoutProps) {
    const user = useRequireAuth();

    if (!user) {
        return null;
    }

    return (
        <div className="relative flex h-screen w-full overflow-hidden bg-surface-page text-text-primary">
            {!isSidebarCollapsed && (
                <aside className="h-full w-workspace-sidebar shrink-0 overflow-hidden border-r border-border-default bg-surface-elevated">
                    {sidebar}
                </aside>
            )}

            <main className="flex h-full min-w-0 flex-1 flex-col bg-surface-page">
                {children}
            </main>

            {!isPanelCollapsed && panel && panelMode === 'overlay' && (
                <div
                    aria-hidden="true"
                    className="absolute inset-y-0 right-0 z-10 bg-base-charcoal/60"
                    style={{
                        left: isSidebarCollapsed
                            ? 0
                            : 'var(--layout-workspace-sidebar-width)',
                    }}
                />
            )}

            {!isPanelCollapsed &&
                panel &&
                (panelMode === 'overlay' ? (
                    <aside
                        className="absolute inset-y-0 right-0 z-20 flex w-[min(1160px,calc(100vw-var(--layout-workspace-sidebar-width)-200px))] flex-col overflow-hidden border-l border-border-default bg-surface-raised shadow-2xl"
                        style={{
                            width: isSidebarCollapsed
                                ? 'min(1160px, calc(100vw - 200px))'
                                : 'min(1160px, calc(100vw - var(--layout-workspace-sidebar-width) - 200px))',
                        }}
                    >
                        {panel}
                    </aside>
                ) : (
                    <aside className="h-full w-workspace-panel shrink-0 overflow-hidden border-l border-border-default bg-surface-raised">
                        {panel}
                    </aside>
                ))}
        </div>
    );
}
