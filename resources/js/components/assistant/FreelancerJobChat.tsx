import { ArrowUp } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { JobChatMessage } from '@/types/models';

type FreelancerJobChatProps = {
    jobId: string;
    clientName: string;
    messages: JobChatMessage[];
    currentUserId: string;
    onSend: (content: string) => Promise<string | null>;
};

export function FreelancerJobChat({
    jobId,
    clientName,
    messages,
    currentUserId,
    onSend,
}: FreelancerJobChatProps) {
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const listRef = useRef<HTMLDivElement>(null);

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

    return (
        <section className="flex min-h-[420px] flex-1 flex-col gap-3 rounded-card border border-border-default bg-surface-elevated p-5">
            <div className="flex flex-col gap-1">
                <h3 className="font-heading text-body font-semibold text-text-primary">
                    Hubungi Klien
                </h3>
                <p className="text-small text-text-secondary">
                    Chat langsung dengan {clientName} tentang lowongan ini.
                </p>
            </div>

            <div
                ref={listRef}
                className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto rounded-sm bg-surface-page bg-cover bg-center p-3"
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
                    className="text-caption text-semantic-error-shade"
                >
                    {error}
                </p>
            )}

            <form
                onSubmit={(event) => void handleSubmit(event)}
                className="flex items-end gap-2 rounded-chat-input bg-surface-page px-3 py-1.5 focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-elevated"
            >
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
            </form>
        </section>
    );
}
