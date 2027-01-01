import { CalendarDays, CircleDollarSign, Clock } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatDate, formatDurationDays } from '@/lib/format';
import type { AppUser, JobPost } from '@/types/models';

type JobSummaryCardProps = {
    job: JobPost;
    client?: AppUser;
};

export function JobSummaryCard({ job, client }: JobSummaryCardProps) {
    return (
        <article className="flex flex-col gap-4 rounded-card bg-surface-elevated p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-small text-text-secondary">
                        {job.category}
                    </span>
                    <h1 className="font-heading text-h4 font-semibold text-text-primary">
                        {job.title}
                    </h1>
                    {client && (
                        <div className="mt-1 flex items-center gap-2 text-small text-text-secondary">
                            <Avatar
                                src={client.avatarUrl}
                                alt=""
                                name={client.fullName}
                                size="xs"
                            />
                            <span>
                                Diposting oleh{' '}
                                <span className="font-medium text-text-primary">
                                    {client.fullName}
                                </span>
                            </span>
                        </div>
                    )}
                </div>
                <JobStatusBadge status={job.status} />
            </div>

            <p className="text-small leading-relaxed text-text-secondary">
                {job.summary}
            </p>

            {job.skills.length > 0 && (
                <div className="flex flex-col gap-2">
                    <h2 className="text-small font-medium text-text-primary">
                        Kebutuhan keahlian
                    </h2>
                    <SkillPills skills={job.skills} />
                </div>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-default pt-4 text-small text-text-secondary">
                <span className="inline-flex items-center gap-1.5">
                    <CircleDollarSign
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    Budget{' '}
                    <span className="font-medium text-text-primary">
                        {formatCurrency(job.budget)}
                    </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <Clock
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    {formatDurationDays(job.durationDays)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <CalendarDays
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    Batas lamaran {formatDate(job.closesAt)}
                </span>
            </div>
        </article>
    );
}
