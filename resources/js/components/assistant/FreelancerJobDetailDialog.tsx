import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { FreelancerApplyCard } from '@/components/assistant/FreelancerApplyCard';
import { JobChatSidebar } from '@/components/jobs/JobChatSidebar';
import { JobSummaryCard } from '@/components/jobs/JobSummaryCard';
import { IconButton } from '@/components/ui/IconButton';
import { useFocusTrap } from '@/lib/useFocusTrap';
import type {
    AppUser,
    JobApplication,
    JobChatMessage,
    JobPost,
} from '@/types/models';

type FreelancerJobDetailDialogProps = {
    job: JobPost;
    client?: AppUser;
    application?: JobApplication;
    messages: JobChatMessage[];
    currentUser: AppUser;
    usersById: Map<string, AppUser>;
    onApply: (jobId: string, proposedAmount: number) => Promise<string | null>;
    onSend: (jobId: string, content: string) => Promise<string | null>;
    onCreateRoom: (jobId: string) => Promise<string | null>;
    onClose: () => void;
};

export function FreelancerJobDetailDialog({
    job,
    client,
    application,
    messages,
    currentUser,
    usersById,
    onApply,
    onSend,
    onCreateRoom,
    onClose,
}: FreelancerJobDetailDialogProps) {
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);

    useFocusTrap(dialogRef, true);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    return (
        <div
            role="presentation"
            className="fixed inset-0 z-50 flex items-center justify-center bg-base-charcoal/70 p-6"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="flex max-h-full w-full max-w-[960px] flex-col overflow-hidden rounded-card border border-border-default bg-surface-page"
            >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border-default bg-surface-elevated px-5 py-3.5">
                    <div className="min-w-0">
                        <h2
                            id={titleId}
                            className="font-heading text-h5 font-semibold text-text-primary"
                        >
                            Detail Lowongan
                        </h2>
                        <p className="truncate text-small text-text-secondary">
                            {job.title}
                        </p>
                    </div>
                    <IconButton
                        aria-label="Tutup detail lowongan"
                        size="sm"
                        autoFocus
                        onClick={onClose}
                    >
                        <X aria-hidden="true" className="size-4" />
                    </IconButton>
                </header>

                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                        <div className="flex min-h-0 flex-col gap-3 lg:max-h-[540px] lg:overflow-y-auto lg:pr-1">
                            <JobSummaryCard
                                job={job}
                                client={client}
                                application={application}
                                compact
                            />

                            {!application && job.status === 'Terbuka' && (
                                <FreelancerApplyCard
                                    key={`apply-${job.id}`}
                                    job={job}
                                    onApply={(proposedAmount) =>
                                        onApply(job.id, proposedAmount)
                                    }
                                />
                            )}

                            {!application && job.status !== 'Terbuka' && (
                                <p className="text-small text-text-secondary">
                                    {job.status === 'Terisi'
                                        ? 'Lowongan ini sudah terisi.'
                                        : 'Lowongan ini sudah ditutup sehingga tidak dapat dilamar.'}
                                </p>
                            )}
                        </div>

                        <JobChatSidebar
                            key={`chat-${job.id}`}
                            job={job}
                            currentUser={currentUser}
                            messages={messages}
                            usersById={usersById}
                            applications={application ? [application] : []}
                            selectedFreelancerId={null}
                            onSelectFreelancer={() => {}}
                            onSend={(_, content) => onSend(job.id, content)}
                            onCreateRoom={() => onCreateRoom(job.id)}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}
