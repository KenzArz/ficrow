import { Link } from '@inertiajs/react';
import { Sparkles, Star } from 'lucide-react';
import { SkillPills } from '@/components/assistant/SkillPills';
import { ApplicationStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { formatCurrency, formatDate } from '@/lib/format';
import { assistant, job as jobRoute } from '@/routes';
import type {
    AppUser,
    Freelancer,
    JobApplication,
    JobPost,
} from '@/types/models';

type WorkerJobsSidebarProps = {
    user: AppUser;
    freelancer?: Freelancer;
    openJobs: JobPost[];
    usersById: Map<string, AppUser>;
    applicationsByJobId: Map<string, JobApplication>;
};

export function WorkerJobsSidebar({
    user,
    freelancer,
    openJobs,
    usersById,
    applicationsByJobId,
}: WorkerJobsSidebarProps) {
    return (
        <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-4 rounded-card bg-surface-elevated p-5">
                <h2 className="text-small font-semibold text-text-primary">
                    Profil Freelancer
                </h2>
                <div className="flex items-start gap-3">
                    <Avatar
                        src={user.avatarUrl}
                        alt=""
                        name={user.fullName}
                        size="lg"
                    />
                    <div className="min-w-0">
                        <p className="truncate text-body font-medium text-text-primary">
                            {user.fullName}
                        </p>
                        {freelancer && (
                            <p className="text-small text-text-secondary">
                                {freelancer.title}
                            </p>
                        )}
                        {freelancer && (
                            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-text-secondary">
                                <span className="inline-flex items-center gap-1">
                                    <Star
                                        aria-hidden="true"
                                        className="size-3.5 fill-accent-amber text-accent-amber"
                                    />
                                    {freelancer.rating.toFixed(1)} (
                                    {freelancer.reviewCount} Ulasan)
                                </span>
                                <span>{freelancer.projectCount} Proyek</span>
                            </div>
                        )}
                    </div>
                </div>
                {freelancer && freelancer.skills.length > 0 && (
                    <SkillPills skills={freelancer.skills} />
                )}
            </section>

            <section className="flex flex-col gap-4 rounded-card bg-surface-elevated p-5">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="text-small font-semibold text-text-primary">
                        Lowongan Terbuka
                    </h2>
                    <span className="text-caption text-text-muted">
                        {openJobs.length}
                    </span>
                </div>

                {openJobs.length === 0 ? (
                    <p className="text-small text-text-secondary">
                        Belum ada lowongan terbuka.
                    </p>
                ) : (
                    <ul className="flex flex-col divide-y divide-border-default">
                        {openJobs.map((job) => {
                            const client = usersById.get(job.clientId);
                            const application = applicationsByJobId.get(job.id);

                            return (
                                <li
                                    key={job.id}
                                    className="py-3 first:pt-0 last:pb-0"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <span className="text-caption text-text-secondary">
                                            {job.category}
                                        </span>
                                        {application && (
                                            <ApplicationStatusBadge
                                                status={application.status}
                                                size="sm"
                                            />
                                        )}
                                    </div>
                                    <Link
                                        href={jobRoute.url(job.id)}
                                        className="mt-1 block text-small font-medium text-text-primary transition-colors hover:text-base-turquoise focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                    >
                                        {job.title}
                                    </Link>
                                    <div className="mt-1 flex items-center gap-1.5 text-caption text-text-secondary">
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
                                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-text-secondary">
                                        <span>
                                            {formatCurrency(job.budget)}
                                        </span>
                                        <span>
                                            Batas {formatDate(job.closesAt)}
                                        </span>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}

                <Link
                    href={assistant.url()}
                    className="inline-flex items-center gap-1.5 self-start rounded-sm text-small font-medium text-base-turquoise transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                >
                    <Sparkles
                        aria-hidden="true"
                        className="size-4"
                        strokeWidth={1.75}
                    />
                    Cari lowongan lewat Asisten
                </Link>
            </section>
        </div>
    );
}
