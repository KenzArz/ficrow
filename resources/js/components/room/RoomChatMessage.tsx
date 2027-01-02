import { AiAvatar } from '@/components/assistant/AiAvatar';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/utils';
import type { AppUser, Message } from '@/types/models';

type RoomChatMessageProps = {
    message: Message;
    isOwn: boolean;
    sender?: AppUser;
};

export function RoomChatMessage({
    message,
    isOwn,
    sender,
}: RoomChatMessageProps) {
    return (
        <div
            className={cn('flex', isOwn ? 'justify-end' : 'items-start gap-3')}
        >
            {!isOwn &&
                (message.senderType === 'ai' ? (
                    <AiAvatar />
                ) : (
                    sender && (
                        <Avatar
                            src={sender.avatarUrl}
                            alt=""
                            name={sender.fullName}
                            size="xs"
                        />
                    )
                ))}
            <div
                className={cn(
                    'max-w-[80%] rounded-card px-4 py-2.5 text-small text-text-primary',
                    isOwn ? 'bg-surface-raised' : 'bg-surface-elevated',
                )}
            >
                {message.imageUrl && (
                    <img
                        src={message.imageUrl}
                        alt="Lampiran gambar"
                        className="mb-2 max-h-64 w-full rounded-sm object-cover"
                    />
                )}
                <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
        </div>
    );
}
