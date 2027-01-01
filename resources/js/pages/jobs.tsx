import { Head } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { JobCard } from '@/components/jobs/JobCard';
import { WorkerApplicationCard } from '@/components/jobs/WorkerApplicationCard';
import { WorkerDraftCard } from '@/components/jobs/WorkerDraftCard';
import { WorkerJobsSidebar } from '@/components/jobs/WorkerJobsSidebar';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import MainLayout from '@/layouts/MainLayout';
import { cn } from '@/lib/utils';
import {
    cancelApplication,
    getApplications,
    getFreelancerJobChatMessages,
    getFreelancers,
    getJobPosts,
    getUsers,
} from '@/services/dataService';
import type {
    AppUser,
    ApplicationStatus,
    Freelancer,
    JobApplication,
    JobChatMessage,
    JobPost,
} from '@/types/models';

type StatusFilter = 'Semua' | 'Draft' | ApplicationStatus;

type LowonganPageData = {
    jobs: JobPost[];
    applications: JobApplication[];
    users: AppUser[];
    freelancers: Freelancer[];
    jobChatMessages: JobChatMessage[];
};

const statusTabs: Array<{ value: StatusFilter; label: string }> = [
    { value: 'Semua', label: 'Semua' },
    { value: 'Draft', label: 'Draft' },
    { value: 'Terkirim', label: 'Terkirim' },
    { value: 'Diterima', label: 'Diterima' },
    { value: 'Ditolak', label: 'Ditolak' },
    { value: 'Dibatalkan', label: 'Dibatalkan' },
];

async function loadLowonganPageData(user: AppUser): Promise<LowonganPageData> {
    if (user.role === 'Klien') {
        const [jobItems, applicationsResult] = await Promise.all([
            getJobPosts({ clientId: user.id }),
            getApplications({ actorId: user.id, role: 'Klien' }),
        ]);

        if (!applicationsResult.success) {
            throw new Error(applicationsResult.error.message);
        }

        return {
            jobs: jobItems,
            applications: applicationsResult.data,
            users: [],
            freelancers: [],
            jobChatMessages: [],
        };
    }

    const [
        jobItems,
        applicationsResult,
        userItems,
        freelancerItems,
        chatMessagesResult,
    ] = await Promise.all([
        getJobPosts(),
        getApplications({ actorId: user.id, role: 'Freelancer' }),
        getUsers(),
        getFreelancers(),
        getFreelancerJobChatMessages(user.id),
    ]);

    if (!applicationsResult.success) {
        throw new Error(applicationsResult.error.message);
    }

    if (!chatMessagesResult.success) {
        throw new Error(chatMessagesResult.error.message);
    }

    return {
        jobs: jobItems,
        applications: applicationsResult.data,
        users: userItems,
        freelancers: freelancerItems,
        jobChatMessages: chatMessagesResult.data,
    };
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

function ErrorState({
    message,
    onRetry,
}: {
    message: string;
    onRetry: () => void;
}) {
    return (
        <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-card bg-surface-elevated p-6"
        >
            <p className="text-small text-semantic-error-shade">{message}</p>
            <Button variant="outlineNeutral" size="sm" onClick={onRetry}>
                Coba lagi
            </Button>
        </div>
    );
}

export default function Jobs() {
    const { user } = useAuth();
    const [jobs, setJobs] = useState<JobPost[]>([]);
    const [applications, setApplications] = useState<JobApplication[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
    const [jobChatMessages, setJobChatMessages] = useState<JobChatMessage[]>(
        [],
    );
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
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
                setUsers(data.users);
                setFreelancers(data.freelancers);
                setJobChatMessages(data.jobChatMessages);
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
    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const freelancer = freelancers.find((item) => item.id === user.id);
    const appliedJobIds = new Set(
        applications.map((application) => application.jobId),
    );
    const draftEntries = Array.from(
        jobChatMessages.reduce((map, message) => {
            if (appliedJobIds.has(message.jobId)) {
                return map;
            }

            const existing = map.get(message.jobId);

            if (
                !existing ||
                message.createdAt.localeCompare(existing.createdAt) > 0
            ) {
                map.set(message.jobId, message);
            }

            return map;
        }, new Map<string, JobChatMessage>()),
    )
        .map(([jobId, lastMessage]) => ({
            job: jobsById.get(jobId),
            lastMessage,
        }))
        .filter(
            (entry): entry is { job: JobPost; lastMessage: JobChatMessage } =>
                Boolean(entry.job),
        )
        .sort((first, second) =>
            second.lastMessage.createdAt.localeCompare(
                first.lastMessage.createdAt,
            ),
        );
    const filteredApplications =
        statusFilter === 'Semua' || statusFilter === 'Draft'
            ? applications
            : applications.filter(
                  (application) => application.status === statusFilter,
              );

    function getStatusCount(status: StatusFilter): number {
        if (status === 'Draft') {
            return draftEntries.length;
        }

        return status === 'Semua'
            ? applications.length
            : applications.filter(
                  (application) => application.status === status,
              ).length;
    }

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
                    {isClient ? (
                        <>
                            <h1 className="mb-6 font-heading text-h4 font-semibold text-text-primary">
                                Lowongan anda ({jobs.length})
                            </h1>

                            {isLoading ? (
                                <p
                                    role="status"
                                    className="text-small text-text-secondary"
                                >
                                    Memuat data...
                                </p>
                            ) : error ? (
                                <ErrorState
                                    message={error}
                                    onRetry={() =>
                                        setReloadKey((value) => value + 1)
                                    }
                                />
                            ) : jobs.length === 0 ? (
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
                            )}
                        </>
                    ) : (
                        <div className="flex flex-col gap-6">
                            <div className="flex flex-col gap-1">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="font-heading text-h4 font-semibold text-text-primary">
                                        Lamaran Anda
                                    </h1>
                                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-pill bg-surface-elevated px-2 text-caption font-medium text-text-secondary">
                                        {applications.length}
                                    </span>
                                </div>
                                <p className="text-small text-text-secondary">
                                    Pantau status lamaran dan lanjutkan
                                    komunikasi dengan klien.
                                </p>
                            </div>

                            {actionError && (
                                <p
                                    role="alert"
                                    className="rounded-card border border-semantic-error-base/40 bg-semantic-error-tint px-4 py-3 text-small text-semantic-error-shade"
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
                                <ErrorState
                                    message={error}
                                    onRetry={() =>
                                        setReloadKey((value) => value + 1)
                                    }
                                />
                            ) : (
                                <>
                                    <div
                                        role="tablist"
                                        aria-label="Filter status lamaran"
                                        className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-border-default"
                                    >
                                        {statusTabs.map((tab) => {
                                            const active =
                                                statusFilter === tab.value;

                                            return (
                                                <button
                                                    key={tab.value}
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={active}
                                                    onClick={() =>
                                                        setStatusFilter(
                                                            tab.value,
                                                        )
                                                    }
                                                    className={cn(
                                                        'inline-flex h-10 items-center gap-1.5 border-b-2 text-small font-medium transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:outline-none focus-visible:ring-inset',
                                                        active
                                                            ? 'border-base-turquoise text-text-primary'
                                                            : 'border-transparent text-text-secondary hover:text-text-primary',
                                                    )}
                                                >
                                                    {tab.label}
                                                    <span className="text-caption font-normal text-text-muted">
                                                        (
                                                        {getStatusCount(
                                                            tab.value,
                                                        )}
                                                        )
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
                                        <div className="flex min-w-0 flex-col gap-4">
                                            {statusFilter === 'Draft' ? (
                                                draftEntries.length === 0 ? (
                                                    <EmptyState
                                                        title="Belum ada draft"
                                                        description="Lowongan yang sudah Anda chat tetapi belum dilamar akan muncul di sini."
                                                    />
                                                ) : (
                                                    draftEntries.map(
                                                        ({
                                                            job,
                                                            lastMessage,
                                                        }) => (
                                                            <WorkerDraftCard
                                                                key={job.id}
                                                                job={job}
                                                                client={usersById.get(
                                                                    job.clientId,
                                                                )}
                                                                lastMessage={
                                                                    lastMessage
                                                                }
                                                                currentUserId={
                                                                    user.id
                                                                }
                                                            />
                                                        ),
                                                    )
                                                )
                                            ) : filteredApplications.length ===
                                              0 ? (
                                                <EmptyState
                                                    title="Belum ada lamaran"
                                                    description={
                                                        statusFilter === 'Semua'
                                                            ? 'Cari lowongan yang sedang buka melalui Asisten, lalu lamar dari halaman detail lowongan.'
                                                            : `Belum ada lamaran dengan status ${statusFilter}.`
                                                    }
                                                />
                                            ) : (
                                                filteredApplications.map(
                                                    (application) => {
                                                        const job =
                                                            jobsById.get(
                                                                application.jobId,
                                                            );

                                                        if (!job) {
                                                            return null;
                                                        }

                                                        return (
                                                            <WorkerApplicationCard
                                                                key={
                                                                    application.id
                                                                }
                                                                application={
                                                                    application
                                                                }
                                                                job={job}
                                                                client={usersById.get(
                                                                    job.clientId,
                                                                )}
                                                                disabled={
                                                                    processing
                                                                }
                                                                onCancel={() => {
                                                                    setActionError(
                                                                        null,
                                                                    );
                                                                    setPendingCancel(
                                                                        application,
                                                                    );
                                                                }}
                                                            />
                                                        );
                                                    },
                                                )
                                            )}
                                        </div>

                                        <aside aria-label="Informasi akun">
                                            <WorkerJobsSidebar
                                                user={user}
                                                freelancer={freelancer}
                                            />
                                        </aside>
                                    </div>
                                </>
                            )}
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
