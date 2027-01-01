import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { JobCard } from '@/components/jobs/JobCard';
import { ApplicationStatusBadge } from '@/components/jobs/JobStatusBadge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import MainLayout from '@/layouts/MainLayout';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { job as jobRoute, room as roomRoute } from '@/routes';
import {
    cancelApplication,
    getApplications,
    getJobPosts,
} from '@/services/dataService';
import type { AppUser, JobApplication, JobPost } from '@/types/models';

async function loadLowonganPageData(
    user: AppUser,
): Promise<{ jobs: JobPost[]; applications: JobApplication[] }> {
    const jobsRequest =
        user.role === 'Klien'
            ? getJobPosts({ clientId: user.id })
            : getJobPosts();
    const applicationsRequest =
        user.role === 'Klien'
            ? getApplications({ actorId: user.id, role: 'Klien' })
            : getApplications({ actorId: user.id, role: 'Freelancer' });
    const [jobItems, applicationsResult] = await Promise.all([
        jobsRequest,
        applicationsRequest,
    ]);

    if (!applicationsResult.success) {
        throw new Error(applicationsResult.error.message);
    }

    return { jobs: jobItems, applications: applicationsResult.data };
}

function EmptyState({
    title,
    description,
}: {
    title: string;
    description: string;
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-card bg-surface-elevated px-8 py-16 text-center">
            <h2 className="font-heading text-h4 font-semibold text-text-primary">
                {title}
            </h2>
            <p className="mt-2 max-w-sm text-small text-text-secondary">
                {description}
            </p>
        </div>
    );
}

export default function Jobs() {
    const { user } = useAuth();
    const [jobs, setJobs] = useState<JobPost[]>([]);
    const [applications, setApplications] = useState<JobApplication[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [pendingCancel, setPendingCancel] = useState<JobApplication | null>(
        null,
    );
    const [processing, setProcessing] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!user) {
            return;
        }

        let active = true;
        setIsLoading(true);
        setError(null);

        void loadLowonganPageData(user)
            .then((data) => {
                if (!active) {
                    return;
                }

                setJobs(data.jobs);
                setApplications(data.applications);
            })
            .catch((loadError: unknown) => {
                if (!active) {
                    return;
                }

                setError(
                    loadError instanceof Error
                        ? loadError.message
                        : 'Gagal memuat data.',
                );
            })
            .finally(() => {
                if (active) {
                    setIsLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [user, reloadKey]);

    if (!user) {
        return (
            <MainLayout>
                <div />
            </MainLayout>
        );
    }

    const isClient = user.role === 'Klien';
    const jobsById = new Map(jobs.map((job) => [job.id, job] as const));

    async function handleCancel(): Promise<void> {
        if (!user || !pendingCancel || processing) {
            return;
        }

        setProcessing(true);
        setActionError(null);

        const result = await cancelApplication(pendingCancel.id, user.id);

        if (!result.success) {
            setActionError(result.error.message);
        }

        setPendingCancel(null);
        setProcessing(false);
        setReloadKey((value) => value + 1);
    }

    return (
        <>
            <Head title="Lowongan" />
            <MainLayout>
                <div className="pt-10 pb-16">
                    <h1 className="mb-6 font-heading text-h4 font-semibold text-text-primary">
                        {isClient
                            ? `Lowongan anda (${jobs.length})`
                            : `Lamaran anda (${applications.length})`}
                    </h1>

                    {actionError && (
                        <p
                            role="alert"
                            className="mb-4 rounded-card border border-semantic-error-base/40 bg-semantic-error-tint px-4 py-3 text-small text-semantic-error-shade"
                        >
                            {actionError}
                        </p>
                    )}

                    {isLoading ? (
                        <p
                            role="status"
                            className="text-small text-text-secondary"
                        >
                            Memuat data...
                        </p>
                    ) : error ? (
                        <div
                            role="alert"
                            className="flex flex-col items-start gap-3 rounded-card bg-surface-elevated p-6"
                        >
                            <p className="text-small text-semantic-error-shade">
                                {error}
                            </p>
                            <Button
                                variant="outlineNeutral"
                                size="sm"
                                onClick={() =>
                                    setReloadKey((value) => value + 1)
                                }
                            >
                                Coba lagi
                            </Button>
                        </div>
                    ) : isClient ? (
                        jobs.length === 0 ? (
                            <EmptyState
                                title="Belum ada lowongan"
                                description="Buka lowongan dari brief yang sudah lengkap melalui Asisten."
                            />
                        ) : (
                            <div className="grid grid-cols-1 gap-x-project-grid-gap gap-y-project-row-gap md:grid-cols-2 xl:grid-cols-3">
                                {jobs.map((job) => (
                                    <JobCard
                                        key={job.id}
                                        job={job}
                                        meta={`${applications.filter((application) => application.jobId === job.id).length} pelamar`}
                                    />
                                ))}
                            </div>
                        )
                    ) : applications.length === 0 ? (
                        <EmptyState
                            title="Belum ada lamaran"
                            description="Cari lowongan yang sedang buka melalui Asisten, lalu lamar dari halaman detail lowongan."
                        />
                    ) : (
                        <div className="flex flex-col gap-4">
                            {applications.map((application) => {
                                const job = jobsById.get(application.jobId);

                                if (!job) {
                                    return null;
                                }

                                return (
                                    <article
                                        key={application.id}
                                        className="flex flex-col gap-4 rounded-card bg-surface-elevated p-5 md:flex-row md:items-center md:justify-between"
                                    >
                                        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                                            <span className="text-small text-text-secondary">
                                                {job.category}
                                            </span>
                                            <Link
                                                href={jobRoute.url(job.id)}
                                                className="truncate text-body font-medium text-text-primary hover:underline focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                            >
                                                {job.title}
                                            </Link>
                                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-secondary">
                                                <span>
                                                    Harga diajukan{' '}
                                                    <span className="font-medium text-text-primary">
                                                        {formatCurrency(
                                                            application.proposedAmount,
                                                        )}
                                                    </span>
                                                </span>
                                                <span>
                                                    Dikirim{' '}
                                                    {formatRelativeTime(
                                                        application.createdAt,
                                                    )}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2">
                                            <ApplicationStatusBadge
                                                status={application.status}
                                                size="sm"
                                            />
                                            {application.status ===
                                                'Terkirim' && (
                                                <Button
                                                    variant="outlineNeutral"
                                                    size="sm"
                                                    disabled={processing}
                                                    onClick={() => {
                                                        setActionError(null);
                                                        setPendingCancel(
                                                            application,
                                                        );
                                                    }}
                                                >
                                                    Batalkan
                                                </Button>
                                            )}
                                            {application.status ===
                                                'Diterima' &&
                                                application.roomId && (
                                                    <Button
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => {
                                                            if (
                                                                application.roomId
                                                            ) {
                                                                router.visit(
                                                                    roomRoute.url(
                                                                        application.roomId,
                                                                    ),
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        Buka Room
                                                    </Button>
                                                )}
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </MainLayout>

            <ConfirmDialog
                open={pendingCancel !== null}
                title="Batalkan Lamaran"
                description={
                    pendingCancel
                        ? `Batalkan lamaran untuk "${jobsById.get(pendingCancel.jobId)?.title ?? 'lowongan ini'}"? Lamaran yang dibatalkan tidak dapat dikirim ulang.`
                        : undefined
                }
                confirmLabel="Batalkan Lamaran"
                confirmDisabled={processing}
                cancelDisabled={processing}
                onConfirm={() => void handleCancel()}
                onCancel={() => {
                    if (!processing) {
                        setPendingCancel(null);
                    }
                }}
            />
        </>
    );
}
