import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const toneClasses = {
    error: 'bg-semantic-error-base text-text-primary',
    turquoise: 'bg-base-turquoise text-text-on-primary',
};

type CountBadgeProps = {
    children: ReactNode;
    tone?: keyof typeof toneClasses;
    className?: string;
};

export function CountBadge({
    children,
    tone = 'error',
    className,
}: CountBadgeProps) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                'inline-flex h-4 min-w-4 items-center justify-center rounded-pill px-1 text-caption leading-none font-medium',
                toneClasses[tone],
                className,
            )}
        >
            {children}
        </span>
    );
}
