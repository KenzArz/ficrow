import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type DropdownMenuItem = {
    label: string;
    onSelect: () => void;
};

type DropdownMenuProps = {
    label: string;
    trigger: ReactNode;
    items: DropdownMenuItem[];
    align?: 'start' | 'end';
    side?: 'top' | 'bottom';
    className?: string;
    triggerClassName?: string;
};

export function DropdownMenu({
    label,
    trigger,
    items,
    align = 'end',
    side = 'bottom',
    className,
    triggerClassName,
}: DropdownMenuProps) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const menuId = useId();

    useEffect(() => {
        if (!open) {
            return;
        }

        const handlePointerDown = (event: PointerEvent) => {
            if (
                event.target instanceof Node &&
                !rootRef.current?.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('pointerdown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('pointerdown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [open]);

    return (
        <div
            ref={rootRef}
            className={cn('relative inline-flex items-center', className)}
        >
            <button
                ref={triggerRef}
                type="button"
                aria-label={label}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                onClick={() => setOpen((value) => !value)}
                className={cn(
                    'inline-flex items-center gap-2 rounded-pill text-text-primary transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page',
                    triggerClassName,
                )}
            >
                {trigger}
            </button>

            {open && (
                <div
                    id={menuId}
                    role="menu"
                    className={cn(
                        'absolute z-50 min-w-40 rounded-card border border-border-default bg-surface-elevated p-1',
                        side === 'top'
                            ? 'bottom-full mb-2'
                            : 'top-full mt-2',
                        align === 'end' ? 'right-0' : 'left-0',
                    )}
                >
                    {items.map((item) => (
                        <button
                            key={item.label}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                                setOpen(false);
                                item.onSelect();
                            }}
                            className="flex w-full items-center rounded-sm px-3 py-2 text-left text-small text-text-primary transition-colors hover:bg-surface-raised focus-visible:bg-surface-raised focus-visible:outline-none"
                        >
                            {item.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
