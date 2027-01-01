import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useRequireAuth } from '@/context/AuthContext';

type WorkspaceLayoutProps = {
    sidebar?: ReactNode;
    children: ReactNode;
    panel?: ReactNode;
    isSidebarCollapsed?: boolean;
    isPanelCollapsed?: boolean;
    panelMode?: 'docked' | 'split';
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
    const rootRef = useRef<HTMLDivElement>(null);
    const [layoutWidth, setLayoutWidth] = useState(() =>
        typeof window === 'undefined' ? 1440 : window.innerWidth,
    );

    useEffect(() => {
        if (panelMode !== 'split') {
            return;
        }

        const root = rootRef.current;

        if (!root) {
            return;
        }

        function update(): void {
            if (root) {
                setLayoutWidth(root.getBoundingClientRect().width);
            }
        }

        update();

        const observer = new ResizeObserver(update);
        observer.observe(root);

        return () => observer.disconnect();
    }, [panelMode]);

    if (!user) {
        return null;
    }

    const sidebarWidth = isSidebarCollapsed
        ? 0
        : Math.min(225, Math.max(200, layoutWidth * 0.17578125));
    const splitPanelWidth = Math.min(
        1080,
        Math.max(360, layoutWidth - sidebarWidth - 420),
    );
    const isSplitPanelOpen =
        panelMode === 'split' && !isPanelCollapsed && panel !== null;

    return (
        <div
            ref={rootRef}
            className="flex h-screen w-full overflow-hidden bg-surface-page text-text-primary"
        >
            {!isSidebarCollapsed && (
                <aside className="h-full w-workspace-sidebar shrink-0 overflow-hidden border-r border-border-default bg-surface-elevated">
                    {sidebar}
                </aside>
            )}

            <main className="flex h-full min-w-0 flex-1 flex-col bg-surface-page">
                {children}
            </main>

            {panelMode === 'split' ? (
                <aside
                    aria-hidden={!isSplitPanelOpen}
                    className="h-full shrink-0 overflow-hidden transition-[width] duration-300 ease-in-out"
                    style={{
                        width: isSplitPanelOpen ? splitPanelWidth : 0,
                    }}
                >
                    <div
                        className="flex h-full flex-col overflow-hidden border-l border-border-default bg-surface-raised"
                        style={{ width: splitPanelWidth }}
                    >
                        {panel}
                    </div>
                </aside>
            ) : (
                !isPanelCollapsed &&
                panel && (
                    <aside className="h-full w-workspace-panel shrink-0 overflow-hidden border-l border-border-default bg-surface-raised">
                        {panel}
                    </aside>
                )
            )}
        </div>
    );
}
