import { Head, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ApplicantComparisonDialog } from '@/components/jobs/ApplicantComparisonDialog';
import { ApplyJobDialog } from '@/components/jobs/ApplyJobDialog';
import { JobApplicantList } from '@/components/jobs/JobApplicantList';
import { JobSummaryCard } from '@/components/jobs/JobSummaryCard';
import {
    ApplicationStatusBadge,
    getApplicationCardClassName,
} from '@/components/jobs/JobStatusBadge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import MainLayout from '@/layouts/MainLayout';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { jobs as jobsRoute, room as roomRoute } from '@/routes';
import {
    acceptApplication,
    closeJobPost,
    getApplications,
    getFreelancers,
    getJobPostById,
    getUsers,
    rejectApplication,
} from '@/services/dataService';
import type {
    AppUser,
    Freelancer,
    JobApplication,
    JobPost,
} from '@/types/models';

type PageError = {
    title: string;
    message: string;
};

type JobPageData =
    | {
          status: 'ok';
          job: JobPost;
          applications: JobApplication[];
          users: AppUser[];
          freelancers: Freelancer[];
      }
    | {
          status: 'error';
          error: PageError;
      };

async function loadJobPageData(
    jobId: string,
    user: AppUser,
): Promise<JobPageData> {
    const jobResult = await getJobPostById(jobId, {
        userId: user.id,
        role: user.role,
    });

    if (!jobResult.success) {
        return {
            status: 'error',
            error: {
                title:
                    jobResult.error.code === 'NOT_FOUND'
                        ? 'Lowongan tidak ditemukan'
                        : 'Lowongan tidak dapat diakses',
                message: jobResult.error.message,
            },
        };
    }

    const applicationsResult = await getApplications({
        actorId: user.id,
        role: user.role,
        jobId,
    });

    if (!applicationsResult.success) {
        return {
            status: 'error',
            error: {
                title: 'Lowongan tidak dapat diakses',
                message: applicationsResult.error.message,
            },
        };
    }

    if (user.role === 'Klien') {
        const [users, freelancers] = await Promise.all([
            getUsers(),
            getFreelancers(),
        ]);

        return {
            status: 'ok',
            job: jobResult.data,
            applications: applicationsResult.data,
            users,
            freelancers,
        };
    }

    const users = await getUsers();

    return {
        status: 'ok',
        job: jobResult.data,
        applications: applicationsResult.data,
        users,
        freelancers: [],
    };
}

export default function JobPage() {
    const { url } = usePage();
    const { user } = useAuth();
    const parsedUrl = new URL(url, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const jobId = pathParts[0] === 'lowongan' ? (pathParts[1] ?? null) : null;

    const [job, setJob] = useState<JobPost | null>(null);
    const [applications, setApplications] = useState<JobApplication[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [pageError, setPageError] = useState<PageError | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [pendingAccept, setPendingAccept] = useState<JobApplication | null>(
        null,
    );
    const [pendingReject, setPendingReject] = useState<JobApplication | null>(
        null,
    );
    const [closeDialogOpen, setCloseDialogOpen] = useState(false);
    const [aiDialogOpen, setAiDialogOpen] = useState(false);
    const [applyDialogOpen, setApplyDialogOpen] = useState(false);

    useEffect(() => {
        setJob(null);
        setApplications([]);
        setUsers([]);
        setFreelancers([]);
        setPageError(null);
        setActionError(null);
        setProcessingId(null);
        setPendingAccept(null);
        setPendingReject(null);
        setCloseDialogOpen(false);
        setAiDialogOpen(false);
        setApplyDialogOpen(false);

        if (!user) {
            return;
        }

        if (!jobId) {
            setPageError({
                title: 'Lowongan tidak ditemukan',
                message: 'ID lowongan tidak valid.',
            });
            setIsLoading(false);

            return;
        }

        let active = true;
        setIsLoading(true);

        void loadJobPageData(jobId, user)
            .then((data) => {
                if (!active) {
                    return;
                }

                if (data.status === 'error') {
                    setPageError(data.error);

                    return;
                }

                setJob(data.job);
                setApplications(data.applications);
                setUsers(data.users);
                setFreelancers(data.freelancers);
            })
            .catch((loadError: unknown) => {
                if (!active) {
                    return;
                }

                setPageError({
                    title: 'Gagal memuat lowongan',
                    message:
                        loadError instanceof Error
                            ? loadError.message
                            : 'Terjadi kesalahan.',
                });
            })
            .finally(() => {
                if (active) {
                    setIsLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [jobId, user]);

    if (!user) {
        return (
            <MainLayout>
                <div />
            </MainLayout>
        );
    }

    const isClient = user.role === 'Klien';
    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const freelancersById = new Map(
        freelancers.map((item) => [item.id, item] as const),
    );
    const ownApplication = !isClient
        ? (applications.find(
              (application) => application.freelancerId === user.id,
          ) ?? null)
        : null;

    async function refresh(): Promise<void> {
        if (!jobId || !user) {
            return;
        }

        try {
            const data = await loadJobPageData(jobId, user);

            if (data.status === 'error') {
                setPageError(data.error);

                return;
            }

            setJob(data.job);
            setApplications(data.applications);
            setUsers(data.users);
            setFreelancers(data.freelancers);
            setPageError(null);
        } catch (loadError: unknown) {
            setPageError({
                title: 'Gagal memuat lowongan',
                message:
                    loadError instanceof Error
                        ? loadError.message
                        : 'Terjadi kesalahan.',
            });
        }
    }

    async function handleRetry(): Promise<void> {
        setIsLoading(true);
        await refresh();
        setIsLoading(false);
    }

    async function handleAccept(): Promise<void> {
        if (!user || !pendingAccept || processingId) {
            return;
        }

        setProcessingId(pendingAccept.id);
        setActionError(null);

        const result = await acceptApplication(pendingAccept.id, user.id);

        if (!result.success) {
            setActionError(result.error.message);
        }

        setPendingAccept(null);
        await refresh();
        setProcessingId(null);
    }

    async function handleReject(): Promise<void> {
        if (!user || !pendingReject || processingId) {
            return;
        }

        setProcessingId(pendingReject.id);
        setActionError(null);

        const result = await rejectApplication(pendingReject.id, user.id);

        if (!result.success) {
            setActionError(result.error.message);
        }

        setPendingReject(null);
        await refresh();
        setProcessingId(null);
    }

    async function handleClose(): Promise<void> {
        if (!user || !job || processingId) {
            return;
        }

        setProcessingId('close');
        setActionError(null);

        const result = await closeJobPost(job.id, user.id);

        if (!result.success) {
            setActionError(result.error.message);
        }

        setCloseDialogOpen(false);
        await refresh();
        setProcessingId(null);
    }

    const processing = processingId !== null;
    const backLink = (
        <Link
            href={jobsRoute.url()}
            className="mb-6 inline-flex items-center gap-1.5 text-small text-text-secondary hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
        >
            <ArrowLeft
                aria-hidden="true"
                className="size-4"
                strokeWidth={1.75}
            />
            Kembali ke Lowongan
        </Link>
    );

    if (isLoading) {
        return (
            <>
                <Head title="Lowongan" />
                <MainLayout>
                    <div className="pt-10 pb-16">
                        {backLink}
                        <p
                            role="status"
                            className="text-small text-text-secondary"
                        >
                            Memuat lowongan...
                        </p>
                    </div>
                </MainLayout>
            </>
        );
    }

    if (pageError || !job) {
        return (
            <>
                <Head title="Lowongan" />
                <MainLayout>
                    <div className="pt-10 pb-16">
                        {backLink}
                        <div
                            role="alert"
                            className="flex flex-col items-start gap-3 rounded-card bg-surface-elevated p-8"
                        >
                            <h1 className="font-heading text-h4 font-semibold text-text-primary">
                                {pageError?.title ?? 'Lowongan tidak ditemukan'}
                            </h1>
                            <p className="text-small text-text-secondary">
                                {pageError?.message ??
                                    'Lowongan yang Anda cari tidak tersedia.'}
                            </p>
                            <Button
                                variant="outlineNeutral"
                                size="sm"
                                onClick={() => void handleRetry()}
                            >
                                Coba lagi
                            </Button>
                        </div>
                    </div>
                </MainLayout>
            </>
        );
    }

    return (
        <>
            <Head title={job.title} />
            <MainLayout>
                <div className="pt-10 pb-16">
                    {backLink}

                    <div className="flex flex-col gap-6">
                        <JobSummaryCard
                            job={job}
                            client={
                                isClient
                                    ? undefined
                                    : usersById.get(job.clientId)
                            }
                        />

                        {actionError && (
                            <p
                                role="alert"
                                className="rounded-card border border-semantic-error-base/40 bg-semantic-error-tint px-4 py-3 text-small text-semantic-error-shade"
                            >
                                {actionError}
                            </p>
                        )}

                        {isClient ? (
                            <>
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    <Button
                                        variant="outlineNeutral"
                                        size="md"
                                        disabled={processing}
                                        onClick={() => setAiDialogOpen(true)}
                                    >
                                        <Sparkles
                                            aria-hidden="true"
                                            className="size-4"
                                            strokeWidth={1.75}
                                        />
                                        Tanya AI
                                    </Button>
                                    {job.status === 'Terbuka' && (
                                        <Button
                                            variant="outlineNeutral"
                                            size="md"
                                            disabled={processing}
                                            onClick={() =>
                                                setCloseDialogOpen(true)
                                            }
                                        >
                                            Tutup Lowongan
                                        </Button>
                                    )}
                                </div>

                                <section className="flex flex-col gap-4">
                                    <h2 className="font-heading text-h5 font-semibold text-text-primary">
                                        Pelamar ({applications.length})
                                    </h2>
                                    <JobApplicantList
                                        applications={applications}
                                        usersById={usersById}
                                        freelancersById={freelancersById}
                                        canManage={job.status === 'Terbuka'}
                                        processingId={processingId}
                                        onAccept={setPendingAccept}
                                        onReject={setPendingReject}
                                    />
                                </section>
                            </>
                        ) : (
                            <section
                                className={cn(
                                    'rounded-card border p-6',
                                    ownApplication
                                        ? getApplicationCardClassName(
                                              ownApplication.status,
                                          )
                                        : 'border-border-default bg-surface-elevated',
                                )}
                            >
                                {ownApplication ? (
                                    <div className="flex flex-col gap-3">
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <h2 className="font-heading text-h5 font-semibold text-text-primary">
                                                Status Lamaran
                                            </h2>
                                            <ApplicationStatusBadge
                                                status={ownApplication.status}
                                            />
                                        </div>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-text-secondary">
                                            <span>
                                                Harga diajukan{' '}
                                                <span className="font-medium text-text-primary">
                                                    {formatCurrency(
                                                        ownApplication.proposedAmount,
                                                    )}
                                                </span>
                                            </span>
                                            <span>
                                                Dikirim{' '}
                                                {formatDateTime(
                                                    ownApplication.createdAt,
                                                )}
                                            </span>
                                        </div>
                                        <p className="text-small leading-relaxed text-text-secondary">
                                            {ownApplication.message}
                                        </p>
                                        {ownApplication.status === 'Diterima' &&
                                            ownApplication.roomId && (
                                                <div>
                                                    <Button
                                                        variant="primary"
                                                        size="md"
                                                        onClick={() => {
                                                            if (
                                                                ownApplication.roomId
                                                            ) {
                                                                router.visit(
                                                                    roomRoute.url(
                                                                        ownApplication.roomId,
                                                                    ),
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        Buka Room
                                                    </Button>
                                                </div>
                                            )}
                                        {ownApplication.status ===
                                            'Terkirim' && (
                                            <p className="text-caption text-text-muted">
                                                Lamaran akan otomatis ditolak
                                                jika tidak diproses dalam 36
                                                jam.
                                            </p>
                                        )}
                                    </div>
                                ) : job.status === 'Terbuka' ? (
                                    <div className="flex flex-col items-start gap-3">
                                        <h2 className="font-heading text-h5 font-semibold text-text-primary">
                                            Tertarik dengan lowongan ini?
                                        </h2>
                                        <p className="text-small text-text-secondary">
                                            Kirim lamaran dengan harga yang Anda
                                            ajukan dan pesan singkat.
                                        </p>
                                        <Button
                                            variant="primary"
                                            size="md"
                                            onClick={() =>
                                                setApplyDialogOpen(true)
                                            }
                                        >
                                            Lamar
                                        </Button>
                                    </div>
                                ) : (
                                    <p className="text-small text-text-secondary">
                                        {job.status === 'Terisi'
                                            ? 'Lowongan ini sudah terisi.'
                                            : 'Lowongan ini sudah ditutup sehingga tidak dapat dilamar.'}
                                    </p>
                                )}
                            </section>
                        )}
                    </div>
                </div>
            </MainLayout>

            {isClient && (
                <>
                    <ApplicantComparisonDialog
                        open={aiDialogOpen}
                        jobId={job.id}
                        clientId={user.id}
                        onClose={() => setAiDialogOpen(false)}
                    />

                    <ConfirmDialog
                        open={pendingAccept !== null}
                        title="Terima Pelamar"
                        description={
                            pendingAccept
                                ? `Terima ${
                                      usersById.get(pendingAccept.freelancerId)
                                          ?.fullName ?? 'pelamar'
                                  } untuk "${job.title}"? Proyek dan room akan dibuat, dan lamaran aktif lainnya otomatis ditolak.`
                                : undefined
                        }
                        confirmLabel="Terima"
                        confirmDisabled={processing}
                        cancelDisabled={processing}
                        onConfirm={() => void handleAccept()}
                        onCancel={() => {
                            if (!processing) {
                                setPendingAccept(null);
                            }
                        }}
                    />

                    <ConfirmDialog
                        open={pendingReject !== null}
                        title="Tolak Lamaran"
                        description={
                            pendingReject
                                ? `Tolak lamaran ${
                                      usersById.get(pendingReject.freelancerId)
                                          ?.fullName ?? 'pelamar'
                                  } untuk "${job.title}"?`
                                : undefined
                        }
                        confirmLabel="Tolak"
                        confirmDisabled={processing}
                        cancelDisabled={processing}
                        onConfirm={() => void handleReject()}
                        onCancel={() => {
                            if (!processing) {
                                setPendingReject(null);
                            }
                        }}
                    />

                    <ConfirmDialog
                        open={closeDialogOpen}
                        title="Tutup Lowongan"
                        description={`Tutup lowongan "${job.title}"? Lowongan yang ditutup tidak dapat menerima lamaran baru, dan lamaran yang sudah masuk tetap tampil serta otomatis ditolak setelah 36 jam.`}
                        confirmLabel="Tutup Lowongan"
                        confirmDisabled={processing}
                        cancelDisabled={processing}
                        onConfirm={() => void handleClose()}
                        onCancel={() => {
                            if (!processing) {
                                setCloseDialogOpen(false);
                            }
                        }}
                    />
                </>
            )}

            {!isClient && applyDialogOpen && (
                <ApplyJobDialog
                    job={job}
                    freelancerId={user.id}
                    onApplied={() => void refresh()}
                    onClose={() => setApplyDialogOpen(false)}
                />
            )}
        </>
    );
}
