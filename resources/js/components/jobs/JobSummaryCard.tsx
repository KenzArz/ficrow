import { SkillPills } from '@/components/assistant/SkillPills';
import { JobDescriptionText } from '@/components/jobs/JobDescriptionText';
import {
    ApplicationStatusBadge,
    JobStatusBadge,
} from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import {
    formatCurrency,
    formatDate,
    formatDateTime,
    formatDurationDays,
} from '@/lib/format';
import type { AppUser, JobApplication, JobPost } from '@/types/models';

type JobSummaryCardProps = {
    job: JobPost;
    client?: AppUser;
    application?: JobApplication;
};

const detailItemClassName =
    'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-small';

export function JobSummaryCard({
    job,
    client,
    application,
}: JobSummaryCardProps) {
    return (
        <article className="flex flex-col gap-4 rounded-card border border-border-default bg-surface-elevated p-5">
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex h-6 items-center rounded-pill border border-border-strong bg-surface-raised px-2.5 text-caption text-text-secondary">
                        {job.category}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <JobStatusBadge status={job.status} size="sm" />
                        {application && (
                            <ApplicationStatusBadge
                                status={application.status}
                                size="sm"
                            />
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <h1 className="font-heading text-h4 font-semibold text-text-primary">
                        {job.title}
                    </h1>
                    {client && (
                        <div className="flex items-center gap-2 text-small text-text-secondary">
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

                <div className="flex flex-col gap-1">
                    {job.description && (
                        <h2 className="text-small font-medium text-text-primary">
                            Deskripsi Singkat
                        </h2>
                    )}
                    <p className="text-small leading-relaxed text-text-secondary">
                        {job.summary}
                    </p>
                </div>

                {job.description && (
                    <div className="flex flex-col gap-2">
                        <h2 className="text-small font-medium text-text-primary">
                            Deskripsi Lengkap
                        </h2>
                        <JobDescriptionText text={job.description} />
                    </div>
                )}
            </div>

            {job.skills.length > 0 && <SkillPills skills={job.skills} wrap />}

            <div className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-sm bg-surface-page px-4 py-3 sm:grid-cols-2">
                {application && (
                    <>
                        <div className={detailItemClassName}>
                            <span className="text-text-secondary">
                                Penawaran Anda
                            </span>
                            <span className="font-medium text-text-primary">
                                {formatCurrency(application.proposedAmount)}
                            </span>
                        </div>
                        <div className={detailItemClassName}>
                            <span className="text-text-secondary">Dikirim</span>
                            <span className="text-text-primary">
                                {formatDateTime(application.createdAt)}
                            </span>
                        </div>
                    </>
                )}
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Budget klien</span>
                    <span className="font-medium text-text-primary">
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
            </div>
        </article>
    );
}
