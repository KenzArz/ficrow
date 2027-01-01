import { AiAvatar } from '@/components/assistant/AiAvatar';
import { CandidateAttachmentCard } from '@/components/assistant/CandidateAttachmentCard';
import { JobCard } from '@/components/jobs/JobCard';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import type {
    AppUser,
    CandidateAttachment,
    JobPost,
    Message,
} from '@/types/models';

type ChatMessageProps = {
    message: Message;
    isOwn: boolean;
    sender?: AppUser;
    attachment?: CandidateAttachment;
    jobsById?: Map<string, JobPost>;
};

export function ChatMessage({
    message,
    isOwn,
    sender,
    attachment,
    jobsById,
}: ChatMessageProps) {
    if (message.senderType === 'ai') {
        const linkedJobs = (message.jobIds ?? [])
            .map((jobId) => jobsById?.get(jobId))
            .filter((job): job is JobPost => Boolean(job));

        if (linkedJobs.length > 0) {
            return (
                <div className="flex items-start gap-3">
                    <AiAvatar />
                    <div className="flex max-w-[85%] min-w-0 flex-1 flex-col gap-3">
                        <p className="pt-0.5 text-small whitespace-pre-wrap text-text-primary">
                            {message.content}
                        </p>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {linkedJobs.map((job) => (
                                <JobCard key={job.id} job={job} />
                            ))}
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div className="flex items-start gap-3">
                <AiAvatar />
                <p className="max-w-[85%] pt-0.5 text-small whitespace-pre-wrap text-text-primary">
                    {message.content}
                </p>
            </div>
        );
    }

    return (
        <div
            className={cn('flex', isOwn ? 'justify-end' : 'items-start gap-3')}
        >
            {!isOwn && sender && (
                <Avatar
                    src={sender.avatarUrl}
                    alt=""
                    name={sender.fullName}
                    size="xs"
                />
            )}
            <div
                className={cn(
                    'max-w-[80%] rounded-card text-small text-text-primary',
                    isOwn ? 'bg-surface-raised' : 'bg-surface-elevated',
                    attachment ? 'px-3 py-3' : 'px-4 py-2.5',
                )}
            >
                {attachment && (
                    <CandidateAttachmentCard
                        attachment={attachment}
                        className="mb-2"
                    />
                )}
                <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
        </div>
    );
}
