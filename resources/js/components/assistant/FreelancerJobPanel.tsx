import { Link } from '@inertiajs/react';
import {
    Briefcase,
    CalendarDays,
    ChevronRight,
    CircleDollarSign,
    Clock,
    PanelRightClose,
} from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import {
    ApplicationStatusBadge,
    JobStatusBadge,
} from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { IconButton } from '@/components/ui/IconButton';
import { formatCurrency, formatDate, formatDurationDays } from '@/lib/format';
import { job as jobRoute } from '@/routes';
import type { AppUser, JobApplication, JobPost } from '@/types/models';

type FreelancerJobPanelProps = {
    jobs: JobPost[];
    usersById: Map<string, AppUser>;
    applicationsByJobId: Map<string, JobApplication>;
    onCollapse: () => void;
};

export function FreelancerJobPanel({
    jobs,
    usersById,
    applicationsByJobId,
    onCollapse,
}: FreelancerJobPanelProps) {
    return (
        <div className="flex h-full min-h-0 flex-col">
            <header className="flex h-workspace-header shrink-0 items-center justify-between gap-4 border-b border-border-default pr-4 pl-6">
                <div className="flex min-w-0 items-center gap-2">
                    <h2 className="text-h5 font-medium text-text-primary">
                        Lowongan
                    </h2>
                    <span className="text-small text-text-secondary">
                        ({jobs.length})
                    </span>
                </div>
                <IconButton
                    aria-label="Lipat panel"
                    size="sm"
                    onClick={onCollapse}
                >
                    <PanelRightClose
                        aria-hidden="true"
                        className="size-5"
                        strokeWidth={1.75}
                    />
                </IconButton>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
                {jobs.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center text-center">
                        <Briefcase
                            aria-hidden="true"
                            className="size-10 text-text-muted"
                            strokeWidth={1.5}
                        />
                        <h3 className="mt-3 font-heading text-h5 font-semibold text-text-primary">
                            Belum ada lowongan yang cocok
                        </h3>
                        <p className="mt-2 max-w-xs text-small text-text-secondary">
                            Coba ceritakan jenis proyek atau keahlian lain di
                            chat.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {jobs.map((job) => {
                            const client = usersById.get(job.clientId);
                            const application = applicationsByJobId.get(job.id);

                            return (
                                <article
                                    key={job.id}
                                    className="flex flex-col gap-3 rounded-card bg-surface-elevated p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-small text-text-secondary">
                                            {job.category}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {application && (
                                                <ApplicationStatusBadge
                                                    status={application.status}
                                                    size="sm"
                                                />
                                            )}
                                            <JobStatusBadge
                                                status={job.status}
                                                size="sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <Link
                                            href={jobRoute.url(job.id)}
                                            className="self-start font-heading text-body font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                        >
                                            {job.title}
                                        </Link>
                                        <div className="flex items-center gap-2 text-caption text-text-secondary">
                                            {client && (
                                                <Avatar
                                                    src={client.avatarUrl}
                                                    alt=""
                                                    name={client.fullName}
                                                    size="xs"
                                                />
                                            )}
                                            <span className="truncate">
                                                {client?.fullName ?? 'Klien'}
                                            </span>
                                        </div>
                                    </div>

                                    {job.summary && (
                                        <p className="line-clamp-2 text-small leading-relaxed text-text-secondary">
                                            {job.summary}
                                        </p>
                                    )}

                                    {job.skills.length > 0 && (
                                        <SkillPills skills={job.skills} />
                                    )}

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-text-secondary">
                                        <span className="inline-flex items-center gap-1">
                                            <CircleDollarSign
                                                aria-hidden="true"
                                                className="size-3.5"
                                                strokeWidth={1.75}
                                            />
                                            {formatCurrency(job.budget)}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock
                                                aria-hidden="true"
                                                className="size-3.5"
                                                strokeWidth={1.75}
                                            />
                                            {formatDurationDays(
                                                job.durationDays,
                                            )}
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <CalendarDays
                                                aria-hidden="true"
                                                className="size-3.5"
                                                strokeWidth={1.75}
                                            />
                                            Batas {formatDate(job.closesAt)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-end">
                                        <Link
                                            href={jobRoute.url(job.id)}
                                            className="inline-flex h-7 items-center justify-center gap-2 rounded-pill bg-surface-inverse px-3 text-small font-medium text-text-on-inverse transition-colors hover:bg-neutral-200 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                        >
                                            Lihat Detail
                                            <ChevronRight
                                                aria-hidden="true"
                                                className="size-4"
                                                strokeWidth={1.75}
                                            />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
