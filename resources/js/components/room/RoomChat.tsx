import { ArrowUp, PanelLeftOpen, PanelRightOpen, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { RoomChatMessage } from '@/components/room/RoomChatMessage';
import { Avatar } from '@/components/ui/Avatar';
import { IconButton } from '@/components/ui/IconButton';
import { cn } from '@/lib/utils';
import type { AppUser, Message, Room } from '@/types/models';

const replySuggestions = [
    'Baik, saya akan cek terlebih dahulu.',
    'Apakah ada tenggat khusus untuk proyek ini?',
    'Boleh kirimkan detail kebutuhan proyeknya?',
    'Saya setuju dengan rencana tersebut.',
];

type RoomChatProps = {
    room: Room;
    counterpart: AppUser;
    messages: Message[];
    currentUser: AppUser;
    usersById: Map<string, AppUser>;
    isSidebarCollapsed: boolean;
    isPanelCollapsed: boolean;
    onExpandSidebar: () => void;
    onExpandPanel: () => void;
    onSend: (content: string) => Promise<void>;
};

export function RoomChat({
    room,
    counterpart,
    messages,
    currentUser,
    usersById,
    isSidebarCollapsed,
    isPanelCollapsed,
    onExpandSidebar,
    onExpandPanel,
    onSend,
}: RoomChatProps) {
    const [text, setText] = useState('');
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
    }, [messages.length, room.id]);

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
        await onSend(content);
        setText('');
        setSending(false);
        textareaRef.current?.focus();
    }

    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
        }
    }

    function handleSuggestion(suggestion: string): void {
        setText(suggestion);
        textareaRef.current?.focus();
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
                    <Avatar
                        src={counterpart.avatarUrl}
                        alt=""
                        name={counterpart.fullName}
                        size="sm"
                    />
                    <h1 className="truncate text-h5 font-medium text-text-primary">
                        {counterpart.fullName}
                    </h1>
                </div>

                {isPanelCollapsed && (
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

            <div className="flex-1 overflow-y-auto bg-surface-page">
                <div className="flex flex-col gap-6 px-5 py-6">
                    {messages.map((message) => (
                        <RoomChatMessage
                            key={message.id}
                            message={message}
                            isOwn={
                                message.senderType === 'user' &&
                                message.senderId === currentUser.id
                            }
                            sender={
                                message.senderId
                                    ? usersById.get(message.senderId)
                                    : undefined
                            }
                        />
                    ))}
                    <div ref={endRef} />
                </div>
            </div>

            <div className="shrink-0 px-6 pb-10">
                <div className="mb-3 flex [scrollbar-width:none] gap-2 overflow-x-auto [&::-webkit-scrollbar]:hidden">
                    {replySuggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            type="button"
                            onClick={() => handleSuggestion(suggestion)}
                            className="inline-flex h-8 shrink-0 items-center rounded-pill bg-base-turquoise px-3.5 text-small whitespace-nowrap text-text-on-primary transition-colors hover:bg-turquoise-400 focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>

                <form onSubmit={(event) => void handleSubmit(event)}>
                    <div className="flex min-h-chat-input items-end gap-2 rounded-chat-input bg-surface-raised px-3 py-2 focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-page">
                        <IconButton
                            aria-label="Tambah lampiran"
                            size="sm"
                            className="text-text-secondary hover:bg-surface-overlay"
                        >
                            <Plus aria-hidden="true" className="size-5" />
                        </IconButton>
                        <textarea
                            ref={textareaRef}
                            rows={1}
                            value={text}
                            onChange={(event) => setText(event.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Diskusikan proyek anda"
                            aria-label="Diskusikan proyek anda"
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
        </div>
    );
}
