import { UserRound } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const sizeClasses = {
    xs: 'size-6 text-caption',
    sm: 'size-8 text-small',
    md: 'size-9 text-small',
    lg: 'size-10 text-body',
    xl: 'size-12 text-body',
};

type AvatarProps = {
    src?: string;
    alt: string;
    name?: string;
    size?: keyof typeof sizeClasses;
    className?: string;
};

export function Avatar({
    src,
    alt,
    name,
    size = 'md',
    className,
}: AvatarProps) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const showImage = Boolean(src) && failedSrc !== src;
    const initials = name
        ?.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase();

    return (
        <span
            className={cn(
                'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-pill bg-surface-raised font-medium text-text-secondary',
                sizeClasses[size],
                className,
            )}
        >
            {showImage ? (
                <img
                    src={src}
                    alt={alt}
                    className="size-full object-cover"
                    onError={() => setFailedSrc(src ?? null)}
                />
            ) : (
                <span
                    aria-hidden={alt === '' ? true : undefined}
                    aria-label={alt || undefined}
                    role={alt ? 'img' : undefined}
                    className="inline-flex size-full items-center justify-center"
                >
                    {initials || (
                        <UserRound
                            aria-hidden="true"
                            className="size-1/2"
                        />
                    )}
                </span>
            )}
        </span>
    );
}
