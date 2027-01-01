import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDateTime } from '@/lib/format';
import { useFocusTrap } from '@/lib/useFocusTrap';
import type { Deliverable } from '@/types/models';

type DeliverableDialogProps = {
    deliverable: Deliverable | null;
    coverImageUrl: string;
    canApprove?: boolean;
    onApprove?: (deliverableId: string) => Promise<void>;
    onClose: () => void;
};

export function DeliverableDialog({
    deliverable,
    coverImageUrl,
    canApprove = false,
    onApprove,
    onClose,
}: DeliverableDialogProps) {
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);

    useFocusTrap(dialogRef, Boolean(deliverable));

    useEffect(() => {
        if (!deliverable) {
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
    }, [deliverable, onClose]);

    if (!deliverable) {
        return null;
    }

    const isPreview = deliverable.kind === 'preview';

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
                    <h2
                        id={titleId}
                        className="font-heading text-h5 font-semibold text-text-primary"
                    >
                        {isPreview
                            ? `Preview ${deliverable.version}`
                            : 'Hasil Akhir'}
                    </h2>
                    <IconButton
                        aria-label="Tutup pratinjau"
                        size="sm"
                        autoFocus
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-5">
                    <div className="relative aspect-video w-full overflow-hidden rounded-card bg-surface-raised">
                        <img
                            src={coverImageUrl}
                            alt=""
                            className="size-full object-cover"
                        />
                        <span className="absolute top-3 left-3 inline-flex h-8 items-center rounded-sm border border-base-turquoise/40 bg-base-charcoal/70 px-2.5 text-small font-medium text-text-primary">
                            {isPreview ? deliverable.version : 'Final'}
                        </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        {isPreview ? (
                            <StatusBadge
                                tone={
                                    deliverable.status === 'Disetujui'
                                        ? 'success'
                                        : 'warning'
                                }
                                size="sm"
                            >
                                {deliverable.status}
                            </StatusBadge>
                        ) : (
                            <StatusBadge tone="success" size="sm">
                                Final
                            </StatusBadge>
                        )}
                        <span className="min-w-0 truncate text-small text-text-secondary">
                            {deliverable.fileName}
                        </span>
                    </div>

                    <h3 className="mt-3 text-body font-semibold text-text-primary">
                        {deliverable.title}
                    </h3>
                    <p className="mt-1 text-small text-text-secondary">
                        Diunggah {formatDateTime(deliverable.createdAt)}
                    </p>
                    {deliverable.fileUrl ? (
                        <div className="mt-4">
                            <a
                                href={deliverable.fileUrl}
                                download={deliverable.fileName}
                                className="inline-flex items-center gap-2 rounded-sm border border-base-turquoise px-3 py-2 text-small font-medium text-base-turquoise transition-colors hover:bg-base-turquoise/10"
                            >
                                Unduh {deliverable.fileName}
                            </a>
                        </div>
                    ) : (
                        <p className="mt-4 rounded-sm border border-dashed border-border-default px-3 py-2 text-caption text-text-muted">
                            Pratinjau simulasi lokal. File asli belum diunggah
                            pada data mock.
                        </p>
                    )}
                </div>

                <footer className="flex shrink-0 justify-end gap-2 border-t border-border-default px-5 py-4">
                    {canApprove &&
                        isPreview &&
                        deliverable.status === 'Menunggu Review' &&
                        onApprove && (
                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => void onApprove(deliverable.id)}
                            >
                                Setujui Preview
                            </Button>
                        )}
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
