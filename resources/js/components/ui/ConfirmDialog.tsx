import { useEffect, useId, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { useFocusTrap } from '@/lib/useFocusTrap';

type ConfirmDialogProps = {
    open: boolean;
    title: string;
    description?: string;
    confirmLabel: string;
    cancelLabel?: string;
    confirmDisabled?: boolean;
    cancelDisabled?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

export function ConfirmDialog({
    open,
    title,
    description,
    confirmLabel,
    cancelLabel = 'Batal',
    confirmDisabled = false,
    cancelDisabled = false,
    onConfirm,
    onCancel,
}: ConfirmDialogProps) {
    const titleId = useId();
    const descriptionId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);

    useFocusTrap(dialogRef, open);

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onCancel();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open, onCancel]);

    if (!open) {
        return null;
    }

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-base-charcoal/70 p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onCancel();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descriptionId : undefined}
                className="w-full max-w-sm rounded-card border border-border-default bg-surface-elevated p-6"
            >
                <h2
                    id={titleId}
                    className="font-heading text-h5 font-semibold text-text-primary"
                >
                    {title}
                </h2>
                {description && (
                    <p
                        id={descriptionId}
                        className="mt-2 text-small text-text-secondary"
                    >
                        {description}
                    </p>
                )}
                <div className="mt-6 flex items-center justify-end gap-2">
                    <Button
                        variant="outlineNeutral"
                        size="sm"
                        autoFocus
                        disabled={cancelDisabled}
                        onClick={onCancel}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        variant="primary"
                        size="sm"
                        disabled={confirmDisabled}
                        onClick={onConfirm}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
}
