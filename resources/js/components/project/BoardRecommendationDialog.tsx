import {
    AlertTriangle,
    CheckCircle2,
    Lightbulb,
    Loader2,
    Sparkles,
    X,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { useFocusTrap } from '@/lib/useFocusTrap';
import { recommendBoardTasks } from '@/services/aiService';
import type { BoardRecommendation } from '@/types/ai';

type BoardRecommendationDialogProps = {
    open: boolean;
    projectId: string;
    onClose: () => void;
};

function RecommendationIcon({
    tone,
}: {
    tone: BoardRecommendation['items'][number]['tone'];
}) {
    if (tone === 'warning') {
        return (
            <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-semantic-warning-base"
                strokeWidth={1.75}
            />
        );
    }

    if (tone === 'success') {
        return (
            <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-semantic-success-base"
                strokeWidth={1.75}
            />
        );
    }

    return (
        <Lightbulb
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-base-turquoise"
            strokeWidth={1.75}
        />
    );
}

export function BoardRecommendationDialog({
    open,
    projectId,
    onClose,
}: BoardRecommendationDialogProps) {
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [recommendation, setRecommendation] =
        useState<BoardRecommendation | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useFocusTrap(dialogRef, open);

    useEffect(() => {
        if (!open) {
            return;
        }

        let active = true;
        setIsLoading(true);
        setError(null);
        setRecommendation(null);

        void recommendBoardTasks({ projectId }).then((result) => {
            if (!active) {
                return;
            }

            if (result.success) {
                setRecommendation(result.data);
            } else {
                setError(result.error.message);
            }

            setIsLoading(false);
        });

        return () => {
            active = false;
        };
    }, [open, projectId]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onClose]);

    if (!open) {
        return null;
    }

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-base-charcoal/70 p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-card border border-border-default bg-surface-elevated"
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border-default px-5 py-4">
                    <div className="flex min-w-0 items-center gap-2">
                        <Sparkles
                            aria-hidden="true"
                            className="size-5 shrink-0 text-base-turquoise"
                            strokeWidth={1.75}
                        />
                        <h2
                            id={titleId}
                            className="font-heading text-h5 font-semibold text-text-primary"
                        >
                            Rekomendasi AI
                        </h2>
                    </div>
                    <IconButton
                        aria-label="Tutup rekomendasi AI"
                        size="sm"
                        autoFocus
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    {isLoading && (
                        <div className="flex items-center gap-2 text-small text-text-secondary">
                            <Loader2
                                aria-hidden="true"
                                className="size-4 animate-spin"
                                strokeWidth={1.75}
                            />
                            Menganalisis papan tugas...
                        </div>
                    )}

                    {error && (
                        <p className="text-small text-semantic-error-shade">
                            {error}
                        </p>
                    )}

                    {recommendation && (
                        <>
                            <p className="text-small leading-relaxed text-text-secondary">
                                {recommendation.summary}
                            </p>
                            <ul className="mt-4 flex flex-col gap-3">
                                {recommendation.items.map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-start gap-3 rounded-card border border-border-default bg-surface-raised p-3.5"
                                    >
                                        <RecommendationIcon tone={item.tone} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-small font-semibold text-text-primary">
                                                    {item.title}
                                                </h3>
                                                {item.taskCode && (
                                                    <span className="rounded-sm bg-surface-page px-1.5 py-0.5 text-caption text-text-muted">
                                                        {item.taskCode}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 text-small leading-snug text-text-secondary">
                                                {item.detail}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </div>

                <footer className="flex shrink-0 justify-end border-t border-border-default px-5 py-4">
                    <Button
                        variant="outlineNeutral"
                        size="sm"
                        onClick={onClose}
                    >
                        Tutup
                    </Button>
                </footer>
            </div>
        </div>
    );
}
