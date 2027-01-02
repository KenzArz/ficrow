import { Link } from '@inertiajs/react';
import { ChevronRight } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { JobStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatDate, formatDurationDays } from '@/lib/format';
import { job as jobRoute } from '@/routes';
import type { AppUser, JobApplication, JobPost } from '@/types/models';

type ClientJobCardProps = {
    job: JobPost;
    applications: JobApplication[];
    usersById: Map<string, AppUser>;
};

const detailItemClassName =
    'flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-small';

export function ClientJobCard({
    job,
    applications,
    usersById,
}: ClientJobCardProps) {
    const jobApplications = applications.filter(
        (application) => application.jobId === job.id,
    );
    const applicantUsers = jobApplications
        .slice(0, 3)
        .map((application) => usersById.get(application.freelancerId))
        .filter((applicant): applicant is AppUser => Boolean(applicant));

    return (
        <article className="flex flex-col gap-4 rounded-card border border-border-default bg-surface-elevated p-5">
            <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex h-6 items-center rounded-pill border border-border-strong bg-surface-raised px-2.5 text-caption text-text-secondary">
                        {job.category}
                    </span>
                    <JobStatusBadge status={job.status} size="sm" />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Link
                        href={jobRoute.url(job.id)}
                        className="self-start font-heading text-h5 font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                    >
                        {job.title}
                    </Link>
                    <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                        {job.summary}
                    </p>
                </div>
            </div>

            {job.skills.length > 0 && <SkillPills skills={job.skills} wrap />}

            <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-sm bg-surface-page px-3 py-2.5 sm:grid-cols-2">
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Budget</span>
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
                    <span className="text-text-secondary">Batas Lamaran</span>
                    <span className="text-text-primary">
                        {formatDate(job.closesAt)}
                    </span>
                </div>
                <div className={detailItemClassName}>
                    <span className="text-text-secondary">Pelamar</span>
                    <span className="font-medium text-text-primary">
                        {jobApplications.length} pelamar
                    </span>
                </div>
            </div>

            {applicantUsers.length > 0 && (
                <div className="flex items-center gap-2">
                    <div className="flex -space-x-2">
                        {applicantUsers.map((applicant) => (
                            <Avatar
                                key={applicant.id}
                                src={applicant.avatarUrl}
                                alt=""
                                name={applicant.fullName}
                                size="xs"
                                className="ring-2 ring-surface-elevated"
                            />
                        ))}
                    </div>
                    <span className="min-w-0 truncate text-caption text-text-secondary">
                        {applicantUsers
                            .map((applicant) => applicant.fullName)
                            .join(', ')}
                        {jobApplications.length > applicantUsers.length
                            ? ` +${jobApplications.length - applicantUsers.length} lainnya`
                            : ''}
                    </span>
                </div>
            )}

            <div className="flex items-center justify-end border-t border-border-default pt-3">
                <Link
                    href={jobRoute.url(job.id)}
                    className="inline-flex h-7 items-center justify-center gap-2 rounded-pill bg-surface-inverse px-3 text-small font-medium text-text-on-inverse transition-colors hover:bg-neutral-200 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                >
                    Kelola Lowongan
                    <ChevronRight
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                </Link>
            </div>
        </article>
    );
}
