import { Head } from '@inertiajs/react';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';

export default function Room() {
    return (
        <>
            <Head title="Room" />
            <WorkspaceLayout>
                <div className="h-full" />
            </WorkspaceLayout>
        </>
    );
}
