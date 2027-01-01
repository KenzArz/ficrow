import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatCurrency } from '@/lib/format';
import {
    APPLICATION_MESSAGE_MAX_LENGTH,
    validateApplicationInput,
} from '@/lib/job';
import { useFocusTrap } from '@/lib/useFocusTrap';
import { createApplication } from '@/services/dataService';
import type { JobPost } from '@/types/models';

type ApplyJobDialogProps = {
    job: JobPost;
    freelancerId: string;
    onApplied: () => void;
    onClose: () => void;
};

export function ApplyJobDialog({
    job,
    freelancerId,
    onApplied,
    onClose,
}: ApplyJobDialogProps) {
    const titleId = useId();
    const amountId = useId();
    const messageId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [amount, setAmount] = useState(String(job.budget));
    const [message, setMessage] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useFocusTrap(dialogRef, true);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !submitting) {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose, submitting]);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const proposedAmount = Number(amount);
        const validationErrors = validateApplicationInput({
            proposedAmount,
            message,
        });

        setErrors(validationErrors);
        setFormError(null);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setSubmitting(true);

        const result = await createApplication({
            jobId: job.id,
            freelancerId,
            proposedAmount,
            message,
        });

        if (!result.success) {
            setFormError(result.error.message);

            if (result.error.details) {
                setErrors(result.error.details);
            }

            setSubmitting(false);

            return;
        }

        setSubmitting(false);
        onApplied();
        onClose();
    }

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-base-charcoal/70 p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !submitting) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="w-full max-w-[480px] overflow-hidden rounded-card border border-border-default bg-surface-elevated"
            >
                <header className="flex items-center justify-between gap-4 border-b border-border-default px-6 py-4">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="font-heading text-h5 font-semibold text-text-primary"
                        >
                            Lamar Lowongan
                        </h2>
                        <p className="mt-1 truncate text-small text-text-secondary">
                            {job.title}
                        </p>
                    </div>
                    <IconButton
                        aria-label="Tutup dialog lamaran"
                        size="sm"
                        disabled={submitting}
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </header>

                <form onSubmit={(event) => void handleSubmit(event)} noValidate>
                    <div className="flex flex-col gap-4 px-6 py-5">
                        <p className="text-small leading-relaxed text-text-secondary">
                            Budget klien{' '}
                            <span className="font-medium text-text-primary">
                                {formatCurrency(job.budget)}
                            </span>
                            . Anda dapat menyetujui budget tersebut atau
                            mengajukan harga lain.
                        </p>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor={amountId}
                                className="text-small font-medium text-text-primary"
                            >
                                Harga yang diajukan{' '}
                                <span
                                    aria-hidden="true"
                                    className="text-semantic-error-shade"
                                >
                                    *
                                </span>
                            </label>
                            <input
                                id={amountId}
                                type="number"
                                min={1}
                                step={1}
                                inputMode="numeric"
                                value={amount}
                                autoFocus
                                disabled={submitting}
                                aria-invalid={Boolean(errors.proposedAmount)}
                                onChange={(event) => {
                                    setAmount(event.target.value);

                                    if (errors.proposedAmount) {
                                        setErrors((current) => {
                                            const next = { ...current };
                                            delete next.proposedAmount;

                                            return next;
                                        });
                                    }
                                }}
                                className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none disabled:opacity-50"
                            />
                            {errors.proposedAmount && (
                                <p className="text-caption text-semantic-error-shade">
                                    {errors.proposedAmount}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-2">
                                <label
                                    htmlFor={messageId}
                                    className="text-small font-medium text-text-primary"
                                >
                                    Pesan lamaran{' '}
                                    <span
                                        aria-hidden="true"
                                        className="text-semantic-error-shade"
                                    >
                                        *
                                    </span>
                                </label>
                                <span
                                    className={
                                        message.length >
                                        APPLICATION_MESSAGE_MAX_LENGTH
                                            ? 'text-caption text-semantic-error-shade'
                                            : 'text-caption text-text-muted'
                                    }
                                >
                                    {message.length}/
                                    {APPLICATION_MESSAGE_MAX_LENGTH}
                                </span>
                            </div>
                            <textarea
                                id={messageId}
                                value={message}
                                rows={4}
                                required
                                disabled={submitting}
                                aria-invalid={Boolean(errors.message)}
                                placeholder="Ceritakan singkat pendekatan dan pengalaman Anda..."
                                onChange={(event) => {
                                    setMessage(event.target.value);

                                    if (errors.message) {
                                        setErrors((current) => {
                                            const next = { ...current };
                                            delete next.message;

                                            return next;
                                        });
                                    }
                                }}
                                className="min-h-24 w-full resize-none rounded-sm border border-border-strong bg-surface-page p-3 text-small leading-relaxed text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none disabled:opacity-50"
                            />
                            {errors.message && (
                                <p className="text-caption text-semantic-error-shade">
                                    {errors.message}
                                </p>
                            )}
                        </div>

                        {formError && (
                            <p
                                role="alert"
                                className="text-small text-semantic-error-shade"
                            >
                                {formError}
                            </p>
                        )}
                    </div>

                    <footer className="flex items-center justify-end gap-2 border-t border-border-default px-6 py-4">
                        <Button
                            variant="outlineNeutral"
                            size="md"
                            disabled={submitting}
                            onClick={onClose}
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            disabled={submitting}
                        >
                            {submitting ? 'Mengirim...' : 'Kirim Lamaran'}
                        </Button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
