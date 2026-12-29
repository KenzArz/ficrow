import type { ClassValue } from 'clsx';
import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: [
                'display',
                'h1',
                'h2',
                'h3',
                'h4',
                'h5',
                'body-lg',
                'body',
                'small',
                'caption',
            ],
            spacing: [
                'page-x',
                'navbar',
                'border',
                'workspace-header',
                'workspace-sidebar',
                'workspace-chat',
                'workspace-panel',
                'project-card',
                'project-grid-gap',
            ],
            radius: ['card', 'hero', 'pill'],
            container: ['page', 'content'],
            font: ['heading'],
        },
    },
});

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
