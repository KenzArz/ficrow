import { Link, router } from '@inertiajs/react';
import { MessageSquare } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import {
    ApplicationStatusBadge,
    getApplicationCardClassName,
    JobStatusBadge,
} from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import {
    formatCurrency,
    formatDate,
    formatDurationDays,
    formatRelativeTime,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import { job as jobRoute, room as roomRoute } from '@/routes';
import type { AppUser, JobApplication, JobPost } from '@/types/models';

type WorkerApplicationCardProps = {
    application: JobApplication;
    job: JobPost;
    client?: AppUser;
    disabled?: boolean;
    onCancel: () => void;
};

const detailItemClassName =
    'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-small';

export function WorkerApplicationCard({
    application,
    job,
    client,
    disabled = false,
    onCancel,
}: WorkerApplicationCardProps) {
    const accepted = application.status === 'Diterima';

    return (
        <article
            className={cn(
                'flex flex-col gap-4 rounded-card border p-5',
                getApplicationCardClassName(application.status),
            )}
        >
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 items-center rounded-pill border border-border-strong bg-surface-raised px-2.5 text-caption text-text-secondary">
                            {job.category}
                        </span>
                        <JobStatusBadge status={job.status} size="sm" />
                    </div>
                    <ApplicationStatusBadge
                        status={application.status}
                        size="sm"
                    />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Link
                        href={jobRoute.url(job.id)}
                        className="self-start font-heading text-h5 font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                    >
                        {job.title}
                    </Link>
                    <div className="flex items-center gap-2 text-small text-text-secondary">
                        {client && (
                            <Avatar
                                src={client.avatarUrl}
                                alt=""
                                name={client.fullName}
                                size="xs"
                            />
                        )}
                        <span>
                            Diposting oleh{' '}
                            <span className="font-medium text-text-primary">
                                {client?.fullName ?? 'Klien'}
                            </span>
                        </span>
                    </div>
                </div>

                {job.summary && (
                    <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                        {job.summary}
                    </p>
                )}
            </div>

            {job.skills.length > 0 && <SkillPills skills={job.skills} />}

            <div className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-sm bg-surface-page px-4 py-3 sm:grid-cols-2">
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Penawaran Anda</span>
                    <span className="font-medium text-text-primary">
                        {formatCurrency(application.proposedAmount)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Budget klien</span>
                    <span className="text-text-primary">
                        {formatCurrency(job.budget)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Durasi</span>
                    <span className="text-text-primary">
                        {formatDurationDays(job.durationDays)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Batas lamaran</span>
                    <span className="text-text-primary">
                        {formatDate(job.closesAt)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Dikirim</span>
                    <span className="text-text-primary">
                        {formatRelativeTime(application.createdAt)}
                    </span>
                </div>
            </div>

            <div className="flex flex-col gap-1 text-small">
                <span className="text-caption text-text-muted">
                    Pesan lamaran
                </span>
                <p className="leading-relaxed text-text-secondary">
                    {application.message}
                </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border-default pt-3">
                <Link
                    href={jobRoute.url(job.id)}
                    className="inline-flex h-7 items-center justify-center rounded-pill border border-border-default bg-transparent px-3 text-small font-medium text-text-primary transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                >
                    Lihat Detail
                </Link>
                {application.status === 'Terkirim' && (
                    <Button
                        variant="outlineNeutral"
                        size="sm"
                        disabled={disabled}
                        onClick={onCancel}
                    >
                        Batalkan
                    </Button>
                )}
                {accepted && application.roomId && (
                    <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                            if (application.roomId) {
                                router.visit(roomRoute.url(application.roomId));
                            }
                        }}
                    >
                        <MessageSquare
                            aria-hidden="true"
                            className="size-4"
                            strokeWidth={1.75}
                        />
                        Buka Room
                    </Button>
                )}
            </div>
        </article>
    );
}
