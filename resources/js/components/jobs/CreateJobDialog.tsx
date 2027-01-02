import { X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import {
    addDaysToDateString,
    getJakartaDateString,
    getJobSnapshot,
    validateJobPostInput,
} from '@/lib/job';
import { useFocusTrap } from '@/lib/useFocusTrap';
import { createJobPost } from '@/services/dataService';
import type { Brief, JobPost } from '@/types/models';

type CreateJobDialogProps = {
    brief: Brief;
    clientId: string;
    onCreated: (job: JobPost) => void;
    onClose: () => void;
};

export function CreateJobDialog({
    brief,
    clientId,
    onCreated,
    onClose,
}: CreateJobDialogProps) {
    const titleId = useId();
    const budgetId = useId();
    const durationId = useId();
    const closesAtId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [budget, setBudget] = useState('');
    const [durationDays, setDurationDays] = useState('');
    const [closesAt, setClosesAt] = useState(() =>
        addDaysToDateString(getJakartaDateString(), 14),
    );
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

    const snapshot = getJobSnapshot(brief);
    const minClosesAt = addDaysToDateString(getJakartaDateString(), 1);

    function clearError(key: string): void {
        setErrors((current) => {
            if (!current[key]) {
                return current;
            }

            const next = { ...current };
            delete next[key];

            return next;
        });
    }

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const parsedBudget = Number(budget);
        const parsedDuration = Number(durationDays);
        const validationErrors = validateJobPostInput({
            budget: parsedBudget,
            durationDays: parsedDuration,
            closesAt,
        });

        setErrors(validationErrors);
        setFormError(null);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setSubmitting(true);

        const result = await createJobPost({
            briefId: brief.id,
            clientId,
            budget: parsedBudget,
            durationDays: parsedDuration,
            closesAt,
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
        onCreated(result.data);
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
                className="flex max-h-full w-full max-w-[520px] flex-col overflow-hidden rounded-card border border-border-default bg-surface-elevated"
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border-default px-6 py-4">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="font-heading text-h5 font-semibold text-text-primary"
                        >
                            Buka Lowongan
                        </h2>
                        <p className="mt-1 truncate text-small text-text-secondary">
                            {brief.title}
                        </p>
                    </div>
                    <IconButton
                        aria-label="Tutup dialog buka lowongan"
                        size="sm"
                        disabled={submitting}
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </header>

                <form
                    onSubmit={(event) => void handleSubmit(event)}
                    noValidate
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
                        <section className="flex flex-col gap-2 rounded-card border border-border-default bg-surface-raised p-4">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-small font-semibold text-text-primary">
                                    Pratinjau Lowongan
                                </h3>
                                <span className="text-caption text-text-muted">
                                    Dari brief
                                </span>
                            </div>
                            <span className="text-caption text-text-secondary">
                                {snapshot.category}
                            </span>
                            <p className="text-small font-medium text-text-primary">
                                {snapshot.title}
                            </p>
                            {snapshot.summary && (
                                <p className="text-small leading-relaxed text-text-secondary">
                                    {snapshot.summary}
                                </p>
                            )}
                            {snapshot.skills.length > 0 && (
                                <SkillPills skills={snapshot.skills} />
                            )}
                        </section>

                        <p className="text-caption leading-relaxed text-text-muted">
                            Lowongan hanya menampilkan ringkasan brief ini.
                            Brief lengkap tidak ditampilkan kepada freelancer.
                        </p>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor={budgetId}
                                className="text-small font-medium text-text-primary"
                            >
                                Budget (Rp){' '}
                                <span
                                    aria-hidden="true"
                                    className="text-semantic-error-shade"
                                >
                                    *
                                </span>
                            </label>
                            <input
                                id={budgetId}
                                type="number"
                                min={1}
                                step={1}
                                inputMode="numeric"
                                value={budget}
                                autoFocus
                                disabled={submitting}
                                aria-invalid={Boolean(errors.budget)}
                                placeholder="Contoh: 1500000"
                                onChange={(event) => {
                                    setBudget(event.target.value);
                                    clearError('budget');
                                }}
                                className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none disabled:opacity-50"
                            />
                            {errors.budget && (
                                <p className="text-caption text-semantic-error-shade">
                                    {errors.budget}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor={durationId}
                                className="text-small font-medium text-text-primary"
                            >
                                Durasi pengerjaan (hari){' '}
                                <span
                                    aria-hidden="true"
                                    className="text-semantic-error-shade"
                                >
                                    *
                                </span>
                            </label>
                            <input
                                id={durationId}
                                type="number"
                                min={1}
                                step={1}
                                inputMode="numeric"
                                value={durationDays}
                                disabled={submitting}
                                aria-invalid={Boolean(errors.durationDays)}
                                placeholder="Contoh: 14"
                                onChange={(event) => {
                                    setDurationDays(event.target.value);
                                    clearError('durationDays');
                                }}
                                className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none disabled:opacity-50"
                            />
                            {errors.durationDays && (
                                <p className="text-caption text-semantic-error-shade">
                                    {errors.durationDays}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor={closesAtId}
                                className="text-small font-medium text-text-primary"
                            >
                                Batas lamaran{' '}
                                <span
                                    aria-hidden="true"
                                    className="text-semantic-error-shade"
                                >
                                    *
                                </span>
                            </label>
                            <input
                                id={closesAtId}
                                type="date"
                                value={closesAt}
                                min={minClosesAt}
                                disabled={submitting}
                                aria-invalid={Boolean(errors.closesAt)}
                                onChange={(event) => {
                                    setClosesAt(event.target.value);
                                    clearError('closesAt');
                                }}
                                className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary placeholder:text-text-muted focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none disabled:opacity-50"
                            />
                            {errors.closesAt && (
                                <p className="text-caption text-semantic-error-shade">
                                    {errors.closesAt}
                                </p>
                            )}
                        </div>

                        {errors.brief && (
                            <p className="text-small text-semantic-error-shade">
                                {errors.brief}
                            </p>
                        )}

                        {formError && (
                            <p
                                role="alert"
                                className="text-small text-semantic-error-shade"
                            >
                                {formError}
                            </p>
                        )}
                    </div>

                    <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border-default px-6 py-4">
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
                            {submitting ? 'Membuat...' : 'Buka Lowongan'}
                        </Button>
                    </footer>
                </form>
            </div>
        </div>
    );
}
