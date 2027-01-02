import { Link } from '@inertiajs/react';
import { Sparkles } from 'lucide-react';
import { ApplicationStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { assistant, job as jobRoute } from '@/routes';
import type { AppUser, JobApplication, JobPost } from '@/types/models';

type ClientJobsSidebarProps = {
    jobs: JobPost[];
    applications: JobApplication[];
    usersById: Map<string, AppUser>;
};

export function ClientJobsSidebar({
    jobs,
    applications,
    usersById,
}: ClientJobsSidebarProps) {
    const statusCounts = {
        Terbuka: jobs.filter((job) => job.status === 'Terbuka').length,
        Ditutup: jobs.filter((job) => job.status === 'Ditutup').length,
        Terisi: jobs.filter((job) => job.status === 'Terisi').length,
    };
    const jobsById = new Map(jobs.map((job) => [job.id, job] as const));
    const recentApplications = [...applications]
        .sort((first, second) =>
            second.createdAt.localeCompare(first.createdAt),
        )
        .slice(0, 3);

    return (
        <div className="flex flex-col gap-4">
            <section className="flex flex-col gap-3 rounded-card bg-surface-elevated p-5">
                <h2 className="text-small font-semibold text-text-primary">
                    Ringkasan Lowongan
                </h2>
                <dl className="flex flex-col gap-2 text-small">
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-text-secondary">Total Lowongan</dt>
                        <dd className="font-medium text-text-primary">
                            {jobs.length}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-text-secondary">Terbuka</dt>
                        <dd className="font-medium text-text-primary">
                            {statusCounts.Terbuka}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-text-secondary">Ditutup</dt>
                        <dd className="font-medium text-text-primary">
                            {statusCounts.Ditutup}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-text-secondary">Terisi</dt>
                        <dd className="font-medium text-text-primary">
                            {statusCounts.Terisi}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border-default pt-2">
                        <dt className="text-text-secondary">Total Pelamar</dt>
                        <dd className="font-medium text-text-primary">
                            {applications.length}
                        </dd>
                    </div>
                </dl>
            </section>

            <section className="flex flex-col gap-3 rounded-card bg-surface-elevated p-5">
                <h2 className="text-small font-semibold text-text-primary">
                    Pelamar Terbaru
                </h2>
                {recentApplications.length === 0 ? (
                    <p className="text-small text-text-secondary">
                        Belum ada pelamar.
                    </p>
                ) : (
                    <ul className="flex flex-col divide-y divide-border-default">
                        {recentApplications.map((application) => {
                            const job = jobsById.get(application.jobId);
                            const applicant = usersById.get(
                                application.freelancerId,
                            );

                            if (!job || !applicant) {
                                return null;
                            }

                            return (
                                <li
                                    key={application.id}
                                    className="py-3 first:pt-0 last:pb-0"
                                >
                                    <Link
                                        href={jobRoute.url(job.id)}
                                        className="flex items-center gap-2 rounded-sm focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                    >
                                        <Avatar
                                            src={applicant.avatarUrl}
                                            alt=""
                                            name={applicant.fullName}
                                            size="xs"
                                        />
                                        <span className="flex min-w-0 flex-1 flex-col">
                                            <span className="truncate text-small font-medium text-text-primary">
                                                {applicant.fullName}
                                            </span>
                                            <span className="truncate text-caption text-text-secondary">
                                                {job.title}
                                            </span>
                                        </span>
                                        <ApplicationStatusBadge
                                            status={application.status}
                                            size="sm"
                                        />
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </section>

            <section className="flex flex-col gap-3 rounded-card bg-surface-elevated p-5">
                <div className="flex items-center gap-2">
                    <Sparkles
                        aria-hidden="true"
                        className="size-4 text-base-turquoise"
                        strokeWidth={1.75}
                    />
                    <h2 className="text-small font-semibold text-text-primary">
                        Buka Lowongan Baru
                    </h2>
                </div>
                <p className="text-small leading-relaxed text-text-secondary">
                    Belum menemukan kandidat yang cocok? Buat lowongan dari
                    brief yang sudah lengkap melalui Asisten.
                </p>
                <Link
                    href={assistant.url()}
                    className="inline-flex h-9 items-center justify-center gap-2 rounded-pill bg-base-turquoise px-4 text-small font-medium text-text-on-primary transition-colors hover:bg-turquoise-400 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                >
                    Buka di Asisten
                </Link>
            </section>
        </div>
    );
}
