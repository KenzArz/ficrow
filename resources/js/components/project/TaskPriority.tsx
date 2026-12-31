import { cn } from '@/lib/utils';
import type { TaskPriority } from '@/types/models';

const priorityStyles: Record<
    TaskPriority,
    { text: string; activeBars: number }
> = {
    Rendah: { text: 'text-base-turquoise', activeBars: 1 },
    Sedang: { text: 'text-semantic-warning-base', activeBars: 2 },
    Tinggi: { text: 'text-accent-coral', activeBars: 3 },
};

const barHeights = ['h-1.5', 'h-2.5', 'h-3.5'];

type TaskPriorityProps = {
    priority: TaskPriority;
    className?: string;
};

export function TaskPriority({ priority, className }: TaskPriorityProps) {
    const style = priorityStyles[priority];

    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 text-caption font-medium',
                style.text,
                className,
            )}
        >
            <span
                aria-hidden="true"
                className="inline-flex items-end gap-[2px]"
            >
                {barHeights.map((height, index) => (
                    <span
                        key={height}
                        className={cn(
                            'w-1 rounded-pill bg-current',
                            height,
                            index >= style.activeBars && 'opacity-25',
                        )}
                    />
                ))}
            </span>
            {priority}
        </span>
    );
}
