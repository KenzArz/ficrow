import { Loader2, Sparkles, Star, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { useFocusTrap } from '@/lib/useFocusTrap';
import { compareApplicants } from '@/services/aiService';
import type { ApplicantComparison } from '@/types/ai';

type ApplicantComparisonDialogProps = {
    open: boolean;
    jobId: string;
    clientId: string;
    onClose: () => void;
};

export function ApplicantComparisonDialog({
    open,
    jobId,
    clientId,
    onClose,
}: ApplicantComparisonDialogProps) {
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const [comparison, setComparison] = useState<ApplicantComparison | null>(
        null,
    );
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
        setComparison(null);

        void compareApplicants({ jobId, clientId }).then((result) => {
            if (!active) {
                return;
            }

            if (result.success) {
                setComparison(result.data);
            } else {
                setError(result.error.message);
            }

            setIsLoading(false);
        });

        return () => {
            active = false;
        };
    }, [open, jobId, clientId]);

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
                            Perbandingan Pelamar AI
                        </h2>
                    </div>
                    <IconButton
                        aria-label="Tutup perbandingan pelamar"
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
                            Membandingkan pelamar...
                        </div>
                    )}

                    {error && (
                        <p className="text-small text-semantic-error-shade">
                            {error}
                        </p>
                    )}

                    {comparison && (
                        <>
                            <p className="text-small leading-relaxed text-text-secondary">
                                {comparison.summary}
                            </p>

                            {comparison.applicants.length > 0 && (
                                <ul className="mt-4 flex flex-col gap-3">
                                    {comparison.applicants.map((applicant) => (
                                        <li
                                            key={applicant.applicationId}
                                            className="flex flex-col gap-3 rounded-card border border-border-default bg-surface-raised p-3.5"
                                        >
                                            <div className="flex items-start gap-3">
                                                <Avatar
                                                    src={applicant.avatarUrl}
                                                    alt=""
                                                    name={applicant.fullName}
                                                    size="md"
                                                />
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="truncate text-small font-semibold text-text-primary">
                                                        {applicant.fullName}
                                                    </h3>
                                                    <p className="text-caption text-text-secondary">
                                                        {applicant.title}
                                                    </p>
                                                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-secondary">
                                                        <span className="inline-flex items-center gap-1">
                                                            <Star
                                                                aria-hidden="true"
                                                                className="size-3 fill-accent-amber text-accent-amber"
                                                            />
                                                            {applicant.rating.toFixed(
                                                                1,
                                                            )}{' '}
                                                            (
                                                            {
                                                                applicant.reviewCount
                                                            }{' '}
                                                            Ulasan)
                                                        </span>
                                                        <span>
                                                            {
                                                                applicant.projectCount
                                                            }{' '}
                                                            Proyek
                                                        </span>
                                                    </div>
                                                </div>
                                                <span className="shrink-0 text-small font-medium text-text-primary">
                                                    {formatCurrency(
                                                        applicant.proposedAmount,
                                                    )}
                                                </span>
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <span className="text-caption text-text-secondary">
                                                    Keahlian yang cocok (
                                                    {
                                                        applicant.matchingSkills
                                                            .length
                                                    }
                                                    )
                                                </span>
                                                {applicant.matchingSkills
                                                    .length > 0 ? (
                                                    <SkillPills
                                                        skills={
                                                            applicant.matchingSkills
                                                        }
                                                    />
                                                ) : (
                                                    <span className="text-caption text-text-muted">
                                                        Tidak ada keahlian yang
                                                        cocok persis
                                                    </span>
                                                )}
                                            </div>

                                            <p className="text-small leading-relaxed text-text-secondary">
                                                {applicant.message}
                                            </p>

                                            <span className="text-caption text-text-muted">
                                                Dikirim{' '}
                                                {formatRelativeTime(
                                                    applicant.createdAt,
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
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
