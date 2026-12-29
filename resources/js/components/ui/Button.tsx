import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const variantClasses = {
    primary:
        'bg-base-turquoise text-text-on-primary hover:bg-turquoise-400 focus-visible:ring-base-turquoise',
    secondary:
        'bg-surface-inverse text-text-on-inverse hover:bg-neutral-200 focus-visible:ring-base-turquoise',
    outline:
        'border border-base-turquoise bg-transparent text-base-turquoise hover:bg-base-turquoise/10 focus-visible:ring-base-turquoise',
    outlineNeutral:
        'border border-border-default bg-transparent text-text-primary hover:bg-surface-raised focus-visible:ring-base-turquoise',
    ghost:
        'bg-transparent text-text-primary hover:bg-surface-raised focus-visible:ring-base-turquoise',
};

const sizeClasses = {
    sm: 'h-7 px-3 text-small',
    md: 'h-9 px-4 text-small',
    lg: 'h-11 px-5 text-body',
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: keyof typeof variantClasses;
    size?: keyof typeof sizeClasses;
};

export function Button({
    variant = 'primary',
    size = 'md',
    className,
    type = 'button',
    ...props
}: ButtonProps) {
    return (
        <button
            type={type}
            className={cn(
                'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page disabled:cursor-not-allowed disabled:opacity-50',
                variantClasses[variant],
                sizeClasses[size],
                className,
            )}
            {...props}
        />
    );
}
