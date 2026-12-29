import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/utils';

type BrandProps = {
    size?: 'navbar' | 'sidebar';
    className?: string;
};

export function Brand({ size = 'navbar', className }: BrandProps) {
    const isNavbar = size === 'navbar';

    return (
        <span
            className={cn(
                'inline-flex items-center',
                isNavbar ? 'gap-3' : 'gap-2',
                className,
            )}
        >
            <span
                className={cn(
                    'flex shrink-0 items-center justify-center overflow-hidden',
                    isNavbar ? 'size-9' : 'size-6',
                )}
            >
                <img
                    src="/ficrow-logo.svg"
                    alt=""
                    aria-hidden="true"
                    className={cn('max-w-none', isNavbar ? 'size-16' : 'size-11')}
                />
            </span>
            <span
                className={cn(
                    'font-heading font-medium text-text-primary',
                    isNavbar ? 'text-h3' : 'text-h5',
                )}
            >
                {BRAND_NAME}
            </span>
        </span>
    );
}
