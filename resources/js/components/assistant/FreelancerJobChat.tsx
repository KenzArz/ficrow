import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { AppUser, JobChatMessage } from '@/types/models';

type FreelancerJobChatProps = {
    jobId: string;
    client?: AppUser;
    messages: JobChatMessage[];
    currentUserId: string;
    canOpenRoom: boolean;
    onSend: (content: string) => Promise<string | null>;
    onCreateRoom: () => Promise<string | null>;
};

export function FreelancerJobChat({
    jobId,
    client,
    messages,
    currentUserId,
    canOpenRoom,
    onSend,
    onCreateRoom,
}: FreelancerJobChatProps) {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [creatingRoom, setCreatingRoom] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const clientName = client?.fullName ?? 'Klien';

    useEffect(() => {
        setText('');
        setError(null);
    }, [jobId]);

    useEffect(() => {
        const list = listRef.current;

        if (list) {
            list.scrollTop = list.scrollHeight;
        }
    }, [messages.length, jobId]);

    const canSend = text.trim().length > 0 && !sending;

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        const content = text.trim();

        if (!content || sending) {
            return;
        }

        setSending(true);
        setError(null);

        try {
            const sendError = await onSend(content);

            if (sendError) {
                setError(sendError);

                return;
            }

            setText('');
        } finally {
            setSending(false);
        }
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    }

    async function handleCreateRoom(): Promise<void> {
        if (creatingRoom) {
            return;
        }

        setCreatingRoom(true);
        setError(null);

        try {
            const createError = await onCreateRoom();

            if (createError) {
                setError(createError);
            }
        } finally {
            setCreatingRoom(false);
        }
    }

    return (
        <div className="flex h-[540px] flex-col overflow-hidden rounded-card bg-surface-elevated">
            <header className="flex min-h-16 shrink-0 items-center gap-2 border-b border-border-default px-3 py-2">
                {client && (
                    <Avatar
                        src={client.avatarUrl}
                        alt=""
                        name={client.fullName}
                        size="sm"
                    />
                )}
                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-small font-semibold text-text-primary">
                        {clientName}
                    </h3>
                    <p className="truncate text-caption text-text-secondary">
                        Klien
                    </p>
                </div>
                {canOpenRoom && (
                    <Button
                        variant="outline"
                        size="sm"
                        className="shrink-0"
                        disabled={creatingRoom}
                        onClick={() => void handleCreateRoom()}
                    >
                        {creatingRoom ? 'Membuka...' : 'Buka Room'}
                    </Button>
                )}
            </header>

            <div
                ref={listRef}
                className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-surface-page bg-cover bg-center px-3 py-4"
                style={{
                    backgroundImage: "url('/images/background-chat.webp')",
                }}
            >
                {messages.length === 0 ? (
                    <p className="my-auto text-center text-small text-text-secondary">
                        Belum ada pesan. Mulai percakapan tentang lowongan ini.
                    </p>
                ) : (
                    messages.map((message) => {
                        const own = message.senderId === currentUserId;

                        return (
                            <div
                                key={message.id}
                                className={cn(
                                    'flex flex-col gap-1',
                                    own ? 'items-end' : 'items-start',
                                )}
                            >
                                <div className="max-w-[85%] rounded-card bg-surface-raised px-3 py-2 text-small leading-relaxed whitespace-pre-wrap text-text-primary">
                                    {message.content}
                                </div>
                                <span className="text-caption text-text-muted">
                                    {formatRelativeTime(message.createdAt)}
                                </span>
                            </div>
                        );
                    })
                )}
            </div>

            {error && (
                <p
                    role="alert"
                    className="shrink-0 px-3 pt-2 text-caption text-semantic-error-shade"
                >
                    {error}
                </p>
            )}

            <form
                onSubmit={(event) => void handleSubmit(event)}
                className="shrink-0 border-t border-border-default p-3"
            >
                <div className="flex items-end gap-2 rounded-chat-input bg-surface-page px-3 py-1.5 focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-elevated">
                    <textarea
                        rows={1}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={`Tulis pesan ke ${clientName}...`}
                        aria-label="Tulis pesan chat"
                        className="max-h-28 min-h-8 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-small leading-6 text-text-primary placeholder:text-text-muted focus:outline-none"
                    />
                    <button
                        type="submit"
                        aria-label="Kirim pesan"
                        disabled={!canSend}
                        className={cn(
                            'inline-flex size-8 shrink-0 items-center justify-center rounded-pill transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none disabled:cursor-not-allowed',
                            canSend
                                ? 'bg-base-turquoise text-text-on-primary hover:bg-turquoise-400'
                                : 'bg-neutral-500 text-text-on-primary',
                        )}
                    >
                        <ArrowUp
                            aria-hidden="true"
                            className="size-5"
                            strokeWidth={2}
                        />
                    </button>
                </div>
            </form>
        </div>
    );
}
