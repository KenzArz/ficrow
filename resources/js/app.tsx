import { createInertiaApp } from '@inertiajs/react';
import { AuthProvider } from './context/AuthContext';
import { BRAND_NAME } from './lib/brand';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${BRAND_NAME}` : BRAND_NAME),
    progress: {
        color: 'var(--color-base-turquoise)',
    },
    withApp: (app) => <AuthProvider>{app}</AuthProvider>,
});
