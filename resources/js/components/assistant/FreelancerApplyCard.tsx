import { useId, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/format';
import { validateApplicationInput } from '@/lib/job';
import type { JobPost } from '@/types/models';

type FreelancerApplyCardProps = {
    job: JobPost;
    onApply: (proposedAmount: number) => Promise<string | null>;
};

export function FreelancerApplyCard({
    job,
    onApply,
}: FreelancerApplyCardProps) {
    const amountId = useId();
    const [amount, setAmount] = useState(String(job.budget));
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [formError, setFormError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        if (submitting) {
            return;
        }

        const proposedAmount = Number(amount);
        const validationErrors = validateApplicationInput({ proposedAmount });

        setErrors(validationErrors);
        setFormError(null);

        if (Object.keys(validationErrors).length > 0) {
            return;
        }

        setSubmitting(true);

        const error = await onApply(proposedAmount);

        if (error) {
            setFormError(error);
            setSubmitting(false);

            return;
        }

        setSubmitting(false);
    }

    return (
        <section className="flex flex-col gap-3 rounded-card border border-border-default bg-surface-elevated p-4">
            <div className="flex flex-col gap-1">
                <h3 className="font-heading text-body font-semibold text-text-primary">
                    Ajukan Penawaran
                </h3>
                <p className="text-small leading-relaxed text-text-secondary">
                    Budget klien{' '}
                    <span className="font-medium text-text-primary">
                        {formatCurrency(job.budget)}
                    </span>
                    . Tentukan harga yang Anda ajukan; diskusi detail bisa
                    dilakukan lewat chat di samping.
                </p>
            </div>

            <form
                onSubmit={(event) => void handleSubmit(event)}
                noValidate
                className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <label
                        htmlFor={amountId}
                        className="text-small font-medium text-text-primary"
                    >
                        Harga yang diajukan
                    </label>
                    <input
                        id={amountId}
                        type="number"
                        min={1}
                        step={1}
                        inputMode="numeric"
                        value={amount}
                        disabled={submitting}
                        aria-invalid={Boolean(errors.proposedAmount)}
                        onChange={(event) => {
                            setAmount(event.target.value);

                            if (errors.proposedAmount) {
                                setErrors({});
                            }
                        }}
                        className="h-10 w-full rounded-sm border border-border-strong bg-surface-page px-3 text-small text-text-primary focus-visible:border-base-turquoise focus-visible:ring-1 focus-visible:ring-base-turquoise focus-visible:outline-none disabled:opacity-50"
                    />
                    {errors.proposedAmount && (
                        <p className="text-caption text-semantic-error-shade">
                            {errors.proposedAmount}
                        </p>
                    )}
                </div>
                <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={submitting}
                >
                    {submitting ? 'Mengirim...' : 'Kirim Lamaran'}
                </Button>
            </form>

            {formError && (
                <p
                    role="alert"
                    className="text-small text-semantic-error-shade"
                >
                    {formError}
                </p>
            )}
        </section>
    );
}
