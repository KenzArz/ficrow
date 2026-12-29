import { PanelRightClose } from 'lucide-react';
import type { ReactNode } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';

export type AssistantPanelTab = 'draft' | 'kandidat';

const tabs: Array<{ id: AssistantPanelTab; label: string }> = [
    { id: 'draft', label: 'Draft brief' },
    { id: 'kandidat', label: 'Kandidat' },
];

type AssistantPanelProps = {
    activeTab: AssistantPanelTab;
    onTabChange: (tab: AssistantPanelTab) => void;
    onCollapse: () => void;
    children?: ReactNode;
};

export function AssistantPanel({
    activeTab,
    onTabChange,
    onCollapse,
    children,
}: AssistantPanelProps) {
    return (
        <div className="flex h-full min-h-0 flex-col">
            <header className="flex h-workspace-header shrink-0 items-center justify-between border-b border-border-default pr-4 pl-6">
                <div
                    role="tablist"
                    aria-label="Panel asisten"
                    className="flex h-full items-center gap-6"
                >
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === tab.id}
                            onClick={() => onTabChange(tab.id)}
                            className={cn(
                                'inline-flex h-full items-center border-b-2 text-h5 font-medium transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none focus-visible:ring-inset',
                                activeTab === tab.id
                                    ? 'border-base-turquoise text-text-primary'
                                    : 'border-transparent text-text-secondary hover:text-text-primary',
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <IconButton
                    aria-label="Lipat panel"
                    size="sm"
                    onClick={onCollapse}
                >
                    <PanelRightClose
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.75}
                    />
                </IconButton>
            </header>

            <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto">
                {children}
            </div>
        </div>
    );
}
