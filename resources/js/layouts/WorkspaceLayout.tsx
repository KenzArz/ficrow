import type { ReactNode } from 'react';
import { useRequireAuth } from '@/context/AuthContext';

type WorkspaceLayoutProps = {
    sidebar?: ReactNode;
    children: ReactNode;
    panel?: ReactNode;
    isSidebarCollapsed?: boolean;
    isPanelCollapsed?: boolean;
};

export default function WorkspaceLayout({
    sidebar = null,
    children,
    panel = null,
    isSidebarCollapsed = false,
    isPanelCollapsed = false,
}: WorkspaceLayoutProps) {
    const user = useRequireAuth();

    if (!user) {
        return null;
    }

    return (
        <div className="flex h-screen w-full overflow-hidden bg-surface-page text-text-primary">
            {!isSidebarCollapsed && (
                <aside className="h-full w-workspace-sidebar shrink-0 overflow-hidden border-r border-border-default bg-surface-elevated">
                    {sidebar}
                </aside>
            )}

            <main className="flex h-full min-w-0 flex-1 flex-col bg-surface-page">
                {children}
            </main>

            {!isPanelCollapsed && panel && (
                <aside className="h-full w-workspace-panel shrink-0 overflow-hidden border-l border-border-default bg-surface-raised">
                    {panel}
                </aside>
            )}
        </div>
    );
}
