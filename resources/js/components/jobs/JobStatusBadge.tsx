import { StatusBadge } from '@/components/ui/StatusBadge';
import type { StatusTone } from '@/components/ui/StatusBadge';
import type { ApplicationStatus, JobStatus } from '@/types/models';

const jobStatusTones: Record<JobStatus, StatusTone> = {
    Terbuka: 'turquoise',
    Ditutup: 'neutral',
    Terisi: 'success',
};

const applicationStatusTones: Record<ApplicationStatus, StatusTone> = {
    Terkirim: 'info',
    Diterima: 'success',
    Ditolak: 'error',
    Dibatalkan: 'neutral',
};

type BadgeProps = {
    size?: 'sm' | 'md';
    className?: string;
};

export function JobStatusBadge({
    status,
    size,
    className,
}: BadgeProps & { status: JobStatus }) {
    return (
        <StatusBadge
            tone={jobStatusTones[status]}
            size={size}
            className={className}
        >
            {status}
        </StatusBadge>
    );
}

export function ApplicationStatusBadge({
    status,
    size,
    className,
}: BadgeProps & { status: ApplicationStatus }) {
    return (
        <StatusBadge
            tone={applicationStatusTones[status]}
            size={size}
            className={className}
        >
            {status}
        </StatusBadge>
    );
}
