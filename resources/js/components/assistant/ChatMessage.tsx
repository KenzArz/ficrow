import { AiAvatar } from '@/components/assistant/AiAvatar';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import type { AppUser, Message } from '@/types/models';

type ChatMessageProps = {
    message: Message;
    isOwn: boolean;
    sender?: AppUser;
};

export function ChatMessage({ message, isOwn, sender }: ChatMessageProps) {
    if (message.senderType === 'ai') {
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
                    'max-w-[80%] rounded-card px-4 py-2.5 text-small text-text-primary',
                    isOwn ? 'bg-surface-raised' : 'bg-surface-elevated',
                )}
            >
                <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
        </div>
    );
}
