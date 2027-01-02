import {
    ArrowUp,
    MessageCircleDashed,
    PanelLeftOpen,
    PanelRightOpen,
    Plus,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { ChatMessage } from '@/components/assistant/ChatMessage';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';
import type { AppUser, FreelancerChat, Message } from '@/types/models';

type FreelancerAssistantChatProps = {
    chat: FreelancerChat | null;
    messages: Message[];
    currentUser: AppUser;
    initialPrompt?: string;
    isSidebarCollapsed: boolean;
    hasPanel?: boolean;
    isPanelCollapsed?: boolean;
    error?: string | null;
    onExpandSidebar: () => void;
    onExpandPanel?: () => void;
    onSend: (content: string) => Promise<void>;
};

export function FreelancerAssistantChat({
    chat,
    messages,
    currentUser,
    initialPrompt = '',
    isSidebarCollapsed,
    hasPanel = false,
    isPanelCollapsed = false,
    error = null,
    onExpandSidebar,
    onExpandPanel,
    onSend,
}: FreelancerAssistantChatProps) {
    const [text, setText] = useState(initialPrompt);
    const [sending, setSending] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const endRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const textarea = textareaRef.current;

        if (!textarea) {
            return;
        }

        textarea.style.height = 'auto';
        textarea.style.height = `${Math.min(textarea.scrollHeight, 160)}px`;
    }, [text]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: 'end' });
    }, [messages.length]);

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

        try {
            await onSend(content);
            setText('');
        } finally {
            setSending(false);
        }

        textareaRef.current?.focus();
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    }

    return (
        <div className="flex h-full min-h-0 flex-col">
            <header className="flex h-workspace-header shrink-0 items-center justify-between gap-4 border-b border-border-default px-5">
                <div className="flex min-w-0 items-center gap-3">
                    {isSidebarCollapsed && (
                        <IconButton
                            aria-label="Buka sidebar"
                            size="sm"
                            onClick={onExpandSidebar}
                        >
                            <PanelLeftOpen
                                aria-hidden="true"
                                className="size-5"
                                strokeWidth={1.75}
                            />
                        </IconButton>
                    )}
                    <h1 className="truncate text-h5 font-medium text-text-primary">
                        {chat?.title ?? 'Asisten Lowongan'}
                    </h1>
                </div>

                {hasPanel && isPanelCollapsed && onExpandPanel && (
                    <IconButton
                        aria-label="Buka panel"
                        size="sm"
                        onClick={onExpandPanel}
                    >
                        <PanelRightOpen
                            aria-hidden="true"
                            className="size-5"
                            strokeWidth={1.75}
                        />
                    </IconButton>
                )}
            </header>

            {chat === null ? (
                <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
                    <div className="relative">
                        <MessageCircleDashed
                            aria-hidden="true"
                            className="size-12 text-text-muted"
                            strokeWidth={1.5}
                        />
                        <Plus
                            aria-hidden="true"
                            className="absolute -top-1 -right-1 size-4 text-text-primary"
                        />
                    </div>
                    <h2 className="mt-4 font-heading text-h4 font-semibold text-text-primary">
                        Cari lowongan yang sedang buka
                    </h2>
                    <p className="mt-2 max-w-sm text-small text-text-secondary">
                        Ceritakan jenis proyek yang Anda cari. Contoh:
                        &ldquo;carikan job desain grafis yang sedang
                        buka&rdquo;.
                    </p>
                </div>
            ) : (
                <div className="flex-1 overflow-y-auto bg-surface-page">
                    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-6">
                        {messages.length === 0 ? (
                            <p className="text-center text-small text-text-secondary">
                                Belum ada pesan. Tulis kebutuhan lowongan Anda
                                di bawah untuk mulai mencari.
                            </p>
                        ) : (
                            messages.map((message) => (
                                <ChatMessage
                                    key={message.id}
                                    message={message}
                                    isOwn={
                                        message.senderType === 'user' &&
                                        message.senderId === currentUser.id
                                    }
                                />
                            ))
                        )}
                        <div ref={endRef} />
                    </div>
                </div>
            )}

            {error && (
                <p
                    role="alert"
                    className="mx-auto w-full max-w-3xl shrink-0 px-5 pb-2 text-small text-semantic-error-shade"
                >
                    {error}
                </p>
            )}

            <form
                onSubmit={(event) => void handleSubmit(event)}
                className="mx-auto w-full max-w-3xl shrink-0 px-5 pt-2 pb-10"
            >
                <div className="flex min-h-chat-input items-end gap-2 rounded-chat-input bg-surface-raised px-3 py-2 focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-page">
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Cari lowongan, misalnya: desain grafis"
                        aria-label="Cari lowongan"
                        className="max-h-40 min-h-8 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-small leading-6 text-text-primary placeholder:text-text-muted focus:outline-none"
                    />
                    <button
                        type="submit"
                        aria-label="Kirim"
                        disabled={!canSend}
                        className={cn(
                            'inline-flex size-8 shrink-0 items-center justify-center rounded-pill transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised focus-visible:outline-none disabled:cursor-not-allowed',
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
