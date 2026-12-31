import {
    CalendarDays,
    FolderCheck,
    LayoutGrid,
    ListChecks,
    WalletCards,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import {
    formatCompactCurrency,
    formatDate,
    formatDaysRemaining,
} from '@/lib/format';
import {
    getKanbanProgress,
    getPaymentSummary,
    isFinalDeliverable,
} from '@/lib/kanban';
import { cn } from '@/lib/utils';
import type {
    AppUser,
    Deliverable,
    KanbanTask,
    Project,
    ProjectPayment,
} from '@/types/models';

type StatCardProps = {
    title: string;
    icon: ReactNode;
    value: ReactNode;
    subtitle: string;
};

function StatCard({ title, icon, value, subtitle }: StatCardProps) {
    return (
        <article className="flex min-h-[104px] flex-col rounded-card border border-border-default bg-surface-raised p-3.5">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-small text-text-secondary">{title}</h3>
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm bg-neutral-700 text-text-secondary">
                    {icon}
                </span>
            </div>
            <div className="mt-auto">
                <div
                    className={cn(
                        'font-heading text-h5 font-semibold text-text-primary',
                    )}
                >
                    {value}
                </div>
                <p className="mt-1.5 text-caption text-text-secondary">
                    {subtitle}
                </p>
            </div>
        </article>
    );
}

type ProjectOverviewProps = {
    project: Project;
    tasks: KanbanTask[];
    deliverables: Deliverable[];
    payment: ProjectPayment | null;
    counterpart: AppUser;
    isClient: boolean;
};

export function ProjectOverview({
    project,
    tasks,
    deliverables,
    payment,
    counterpart,
    isClient,
}: ProjectOverviewProps) {
    const progress = getKanbanProgress(tasks);
    const paymentSummary = getPaymentSummary(payment);
    const finalDeliverable = deliverables.find(isFinalDeliverable) ?? null;
    const circumference = 2 * Math.PI * 8;
    const dashOffset = circumference * (1 - progress.percentage / 100);
    const paymentValue = payment ? (
        <>
            {formatCompactCurrency(payment.paidAmount)}
            <span className="text-small font-normal">
                /{formatCompactCurrency(payment.totalAmount)}
            </span>
        </>
    ) : (
        'Belum ada'
    );
    const paymentSubtitle = !payment
        ? 'Belum ada data pembayaran'
        : paymentSummary.isPaidOff
          ? 'Pembayaran lunas'
          : `Sisa pelunasan ${formatCompactCurrency(paymentSummary.remainingAmount)}`;
    const finalValue = !finalDeliverable
        ? 'Belum ada'
        : paymentSummary.isPaidOff
          ? 'Siap diunduh'
          : 'Terkunci';
    const finalSubtitle = !finalDeliverable
        ? 'Menunggu preview'
        : paymentSummary.isPaidOff
          ? 'File final telah tersedia'
          : 'Menunggu pelunasan';

    return (
        <section className="@container flex shrink-0 flex-col gap-4">
            <div className="flex flex-col gap-1.5">
                <h2 className="font-heading text-h5 font-semibold text-text-primary">
                    {project.title}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-caption text-text-secondary">
                    <span className="inline-flex items-center gap-1.5">
                        {isClient ? 'Dikerjakan oleh:' : 'Proyek dari:'}
                        <Avatar
                            src={counterpart.avatarUrl}
                            alt=""
                            name={counterpart.fullName}
                            size="xs"
                            className="size-5"
                        />
                        <span className="font-medium text-text-primary">
                            {counterpart.fullName}
                        </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                        <LayoutGrid
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                        {project.category}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 @md:grid-cols-2 @4xl:grid-cols-4">
                <StatCard
                    title="Progres"
                    icon={
                        <ListChecks
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    }
                    value={
                        <span className="flex items-center gap-2">
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 20 20"
                                className="size-6 shrink-0 -rotate-90"
                            >
                                <circle
                                    cx="10"
                                    cy="10"
                                    r="8"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    className="text-neutral-500"
                                />
                                <circle
                                    cx="10"
                                    cy="10"
                                    r="8"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeDasharray={circumference}
                                    strokeDashoffset={dashOffset}
                                    className="text-base-turquoise"
                                />
                            </svg>
                            <span>
                                {progress.done}/{progress.total}
                            </span>
                        </span>
                    }
                    subtitle={
                        progress.total === 0
                            ? 'Belum ada tugas'
                            : `${progress.percentage}% tugas selesai`
                    }
                />
                <StatCard
                    title="Tenggat"
                    icon={
                        <CalendarDays
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    }
                    value={formatDaysRemaining(project.deadline).toLowerCase()}
                    subtitle={formatDate(project.deadline)}
                />
                <StatCard
                    title="Pembayaran"
                    icon={
                        <WalletCards
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    }
                    value={paymentValue}
                    subtitle={paymentSubtitle}
                />
                <StatCard
                    title="Hasil Akhir"
                    icon={
                        <FolderCheck
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    }
                    value={finalValue}
                    subtitle={finalSubtitle}
                />
            </div>
        </section>
    );
}
