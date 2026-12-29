import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StatusTone =
    | 'turquoise'
    | 'neutral'
    | 'info'
    | 'warning'
    | 'error'
    | 'success';

const toneClasses: Record<StatusTone, string> = {
    turquoise:
        'border-base-turquoise/40 bg-turquoise-900 text-turquoise-300',
    neutral:
        'border-border-strong bg-surface-raised text-text-secondary',
    info: 'border-semantic-info-base/40 bg-semantic-info-tint text-semantic-info-shade',
    warning:
        'border-semantic-warning-base/40 bg-semantic-warning-tint text-semantic-warning-shade',
    error:
        'border-semantic-error-base/40 bg-semantic-error-tint text-semantic-error-shade',
    success:
        'border-semantic-success-base/40 bg-semantic-success-tint text-semantic-success-shade',
};

const sizeClasses = {
    sm: 'h-6 px-2 text-caption',
    md: 'h-7 px-2.5 text-small',
};

type StatusBadgeProps = {
    children: ReactNode;
    tone: StatusTone;
    size?: keyof typeof sizeClasses;
    className?: string;
};

export function StatusBadge({
    children,
    tone,
    size = 'md',
    className,
}: StatusBadgeProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center justify-center rounded-pill border font-medium whitespace-nowrap',
                toneClasses[tone],
                sizeClasses[size],
                className,
            )}
        >
            {children}
        </span>
    );
}
