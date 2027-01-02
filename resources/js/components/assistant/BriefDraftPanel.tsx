import { Check, CircleDashed, Copy, Download, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import {
    briefFilename,
    briefSections,
    briefToMarkdown,
    getBriefProgress,
} from '@/lib/brief';
import type { BriefSectionKey } from '@/lib/brief';
import { cn } from '@/lib/utils';
import { finalizeBrief, updateBrief } from '@/services/dataService';
import type { Brief, BriefDraft } from '@/types/models';

type BriefDraftPanelProps = {
    brief: Brief;
    onBriefChange: (brief: Brief) => void;
};

export function BriefDraftPanel({
    brief,
    onBriefChange,
}: BriefDraftPanelProps) {
    const [isEditing, setIsEditing] = useState(false);
    const [copied, setCopied] = useState(false);
    const [finalizing, setFinalizing] = useState(false);
    const [title, setTitle] = useState(brief.title);
    const [category, setCategory] = useState(brief.category);
    const [draft, setDraft] = useState<BriefDraft>(brief.draft);

    useEffect(() => {
        setTitle(brief.title);
        setCategory(brief.category);
        setDraft(brief.draft);
    }, [brief]);

    const currentBrief: Brief = {
        ...brief,
        title,
        category,
        draft,
    };
    const progress = getBriefProgress(currentBrief);
    const markdown = briefToMarkdown(currentBrief);

    async function saveBrief(patch: {
        title?: string;
        category?: string;
        draft?: Partial<BriefDraft>;
    }): Promise<void> {
        const updated = await updateBrief(brief.id, patch);

        if (updated) {
            onBriefChange(updated);
        }
    }

    function handleDownload(): void {
        const blob = new Blob([markdown], {
            type: 'text/markdown;charset=utf-8',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = briefFilename(currentBrief);
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    async function handleCopy(): Promise<void> {
        try {
            await navigator.clipboard.writeText(markdown);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
        } catch {
            setCopied(false);
        }
    }

    function updateSection(key: BriefSectionKey, value: string): void {
        setDraft((current) => ({ ...current, [key]: value }));
    }

    function saveSection(key: BriefSectionKey): void {
        const value = draft[key]?.trim() ?? '';

        if (value === (brief.draft[key] ?? '')) {
            return;
        }

        void saveBrief({ draft: { [key]: value || null } });
    }

    function saveTitle(): void {
        if (title.trim() === brief.title) {
            return;
        }

        void saveBrief({ title: title.trim() });
    }

    function saveCategory(): void {
        if (category.trim() === brief.category) {
            return;
        }

        void saveBrief({ category: category.trim() });
    }

    async function handleFinalize(): Promise<void> {
        if (finalizing || brief.status === 'finalized') {
            return;
        }

        setFinalizing(true);
        const updated = await finalizeBrief(brief.id);
        setFinalizing(false);

        if (updated) {
            onBriefChange(updated);
        }
    }

    return (
        <div className="flex min-h-full flex-col px-6 pt-6 pb-8">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="h-2 w-36 overflow-hidden rounded-pill bg-base-white">
                        <div
                            className="h-full rounded-pill bg-base-turquoise transition-[width]"
                            style={{
                                width: `${(progress / 7) * 100}%`,
                            }}
                        />
                    </div>
                    <span className="shrink-0 text-small text-text-primary">
                        {progress}/7 Terisi
                    </span>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                        aria-label="Unduh brief (.md)"
                        size="sm"
                        onClick={handleDownload}
                    >
                        <Download
                            aria-hidden="true"
                            className="size-5"
                            strokeWidth={1.75}
                        />
                    </IconButton>
                    <IconButton
                        aria-label={copied ? 'Brief disalin' : 'Salin brief'}
                        size="sm"
                        onClick={() => void handleCopy()}
                    >
                        {copied ? (
                            <Check aria-hidden="true" className="size-4" />
                        ) : (
                            <Copy aria-hidden="true" className="size-4" />
                        )}
                    </IconButton>
                    <button
                        type="button"
                        aria-pressed={isEditing}
                        onClick={() => setIsEditing((value) => !value)}
                        className={cn(
                            'inline-flex items-center gap-1.5 rounded-sm px-2 py-1 text-small transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised focus-visible:outline-none',
                            isEditing
                                ? 'text-base-turquoise'
                                : 'text-text-secondary hover:text-text-primary',
                        )}
                    >
                        <Pencil
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Mengedit
                    </button>
                </div>
            </div>

            <div className="mt-6 flex flex-col gap-1">
                {isEditing ? (
                    <input
                        type="text"
                        value={category}
                        onChange={(event) => setCategory(event.target.value)}
                        onBlur={saveCategory}
                        aria-label="Kategori brief"
                        className="w-full rounded-sm bg-transparent text-small text-text-secondary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised focus-visible:outline-none"
                    />
                ) : (
                    <span className="text-small text-text-secondary">
                        {category}
                    </span>
                )}

                {isEditing ? (
                    <input
                        type="text"
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        onBlur={saveTitle}
                        aria-label="Judul brief"
                        className="w-full rounded-sm bg-transparent font-heading text-h4 font-semibold text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised focus-visible:outline-none"
                    />
                ) : (
                    <h2 className="font-heading text-h4 font-semibold text-text-primary">
                        {title}
                    </h2>
                )}
            </div>

            <div className="mt-6 flex flex-col gap-6">
                {briefSections.map((section) => {
                    const value = draft[section.key];
                    const filled = Boolean(value?.trim());

                    async function handleFinalize(): Promise<void> {
                        if (finalizing || brief.status === 'finalized') {
                            return;
                        }

                        setFinalizing(true);
                        const updated = await finalizeBrief(brief.id);
                        setFinalizing(false);

                        if (updated) {
                            onBriefChange(updated);
                        }
                    }

                    return (
                        <section
                            key={section.key}
                            className="flex flex-col gap-2"
                        >
                            <div className="flex items-center gap-2">
                                {filled ? (
                                    <Check
                                        aria-hidden="true"
                                        className="size-4 shrink-0 text-text-primary"
                                        strokeWidth={2}
                                    />
                                ) : (
                                    <CircleDashed
                                        aria-hidden="true"
                                        className="size-4 shrink-0 text-text-muted"
                                        strokeWidth={1.75}
                                    />
                                )}
                                <h3 className="text-small font-medium text-text-primary">
                                    {section.label}
                                </h3>
                            </div>

                            {isEditing ? (
                                <textarea
                                    value={value ?? ''}
                                    onChange={(event) =>
                                        updateSection(
                                            section.key,
                                            event.target.value,
                                        )
                                    }
                                    onBlur={() => saveSection(section.key)}
                                    placeholder={section.guidance}
                                    aria-label={section.label}
                                    rows={Math.max(
                                        2,
                                        Math.ceil((value?.length ?? 0) / 48),
                                    )}
                                    className="w-full resize-none rounded-sm bg-transparent text-small leading-relaxed text-text-primary placeholder:text-text-secondary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised focus-visible:outline-none"
                                />
                            ) : (
                                <p
                                    className={cn(
                                        'text-small leading-relaxed',
                                        filled
                                            ? 'text-text-primary'
                                            : 'text-text-secondary',
                                    )}
                                >
                                    {filled ? value : section.guidance}
                                </p>
                            )}
                        </section>
                    );
                })}
            </div>

            {progress === 7 && (
                <div className="pointer-events-none sticky bottom-4 z-10 mt-6 flex justify-center">
                    <Button
                        variant="secondary"
                        size="md"
                        disabled={finalizing || brief.status === 'finalized'}
                        onClick={() => void handleFinalize()}
                        className="pointer-events-auto disabled:opacity-100"
                    >
                        {brief.status === 'finalized'
                            ? 'Draft Terfinalisasi'
                            : finalizing
                              ? 'Memfinalisasi...'
                              : 'Finalisasi Draft'}
                        <Check aria-hidden="true" className="size-4" />
                    </Button>
                </div>
            )}
        </div>
    );
}
