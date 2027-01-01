import { Link } from '@inertiajs/react';
import { CalendarDays, CircleDollarSign, Clock } from 'lucide-react';
import type { ReactNode } from 'react';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { formatCurrency, formatDate, formatDurationDays } from '@/lib/format';
import { cn } from '@/lib/utils';
import { job as jobRoute } from '@/routes';
import type { JobPost } from '@/types/models';

type JobCardProps = {
    job: JobPost;
    meta?: ReactNode;
    className?: string;
};

export function JobCard({ job, meta, className }: JobCardProps) {
    return (
        <Link
            href={jobRoute.url(job.id)}
            className="group block h-full rounded-card focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
        >
            <article
                className={cn(
                    'flex h-full flex-col gap-3 rounded-card bg-surface-elevated p-5 transition-colors group-hover:bg-surface-raised',
                    className,
                )}
            >
                <div className="flex items-start justify-between gap-3">
                    <span className="text-small text-text-secondary">
                        {job.category}
                    </span>
                    <JobStatusBadge status={job.status} size="sm" />
                </div>

                <div className="flex flex-col gap-1.5">
                    <h3 className="line-clamp-2 text-h5 font-medium text-text-primary">
                        {job.title}
                    </h3>
                    <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                        {job.summary}
                    </p>
                </div>

                <div className="mt-auto flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-small text-text-secondary">
                        <span className="inline-flex items-center gap-1.5">
                            <CircleDollarSign
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.75}
                            />
                            {formatCurrency(job.budget)}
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
                            Batas {formatDate(job.closesAt)}
                        </span>
                    </div>
                    {meta && (
                        <div className="text-caption text-text-secondary">
                            {meta}
                        </div>
                    )}
                </div>
            </article>
        </Link>
    );
}
