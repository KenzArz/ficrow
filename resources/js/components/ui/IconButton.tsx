import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const sizeClasses = {
    sm: 'size-8',
    md: 'size-9',
    lg: 'size-10',
};

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
    'aria-label': string;
    size?: keyof typeof sizeClasses;
};

export function IconButton({
    size = 'md',
    className,
    type = 'button',
    ...props
}: IconButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                'inline-flex shrink-0 items-center justify-center rounded-pill text-text-primary transition-colors hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-base-turquoise disabled:cursor-not-allowed disabled:opacity-50',
                sizeClasses[size],
                className,
            )}
            {...props}
        />
    );
}
