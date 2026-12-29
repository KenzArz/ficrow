import { createInertiaApp } from '@inertiajs/react';
import { BRAND_NAME } from './lib/brand';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${BRAND_NAME}` : BRAND_NAME),
    progress: {
        color: 'var(--color-base-turquoise)',
    },
});
