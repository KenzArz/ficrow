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
                'dashboard-hero',
                'offer-card',
                'filter',
                'chat-input',
                'project-card',
                'project-grid-gap',
                'project-row-gap',
            ],
            radius: ['card', 'hero', 'chat-input', 'pill'],
            container: ['page', 'content', 'hero-input'],
            font: ['heading'],
        },
    },
});

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
