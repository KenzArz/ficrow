import { Circle, CircleCheck } from 'lucide-react';
import type { TaskStatus } from '@/types/models';

export function TaskStatusIcon({ status }: { status: TaskStatus }) {
    if (status === 'Backlog') {
        return (
            <span
                aria-hidden="true"
                className="size-3.5 shrink-0 rounded-pill bg-neutral-500"
            />
        );
    }

    if (status === 'Todo') {
        return (
            <Circle
                aria-hidden="true"
                className="size-4 shrink-0 text-text-secondary"
                strokeWidth={1.75}
            />
        );
    }

    if (status === 'In Progress') {
        return (
            <span
                aria-hidden="true"
                className="size-3.5 shrink-0 rounded-pill bg-base-turquoise"
            />
        );
    }

    return (
        <CircleCheck
            aria-hidden="true"
            className="size-4 shrink-0 text-semantic-success-base"
            strokeWidth={2}
        />
    );
}
