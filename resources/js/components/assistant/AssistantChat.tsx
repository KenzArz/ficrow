import { ArrowUp, PanelLeftOpen, PanelRightOpen, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { BriefCompleteOptions } from '@/components/assistant/BriefCompleteOptions';
import { CandidateAttachmentCard } from '@/components/assistant/CandidateAttachmentCard';
import { ChatMessage } from '@/components/assistant/ChatMessage';
import { IconButton } from '@/components/ui/IconButton';
import { getBriefProgress } from '@/lib/brief';
import { cn } from '@/lib/utils';
import type {
    AppUser,
    Brief,
    CandidateAttachment,
    Message,
} from '@/types/models';

type AssistantChatProps = {
    brief: Brief;
    messages: Message[];
    currentUser: AppUser;
    usersById: Map<string, AppUser>;
    attachments: Map<string, CandidateAttachment>;
    attachment: CandidateAttachment | null;
    initialPrompt?: string;
    isSidebarCollapsed: boolean;
    isPanelCollapsed: boolean;
    onExpandSidebar: () => void;
    onExpandPanel: () => void;
    onSend: (content: string) => Promise<void>;
    onFindCandidates?: () => void;
    onOpenCreateJob?: () => void;
};

export function AssistantChat({
    brief,
    messages,
    currentUser,
    usersById,
    attachments,
    attachment,
    initialPrompt = '',
    isSidebarCollapsed,
    isPanelCollapsed,
    onExpandSidebar,
    onExpandPanel,
    onSend,
    onFindCandidates,
    onOpenCreateJob,
}: AssistantChatProps) {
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

    useEffect(() => {
        if (attachment) {
            textareaRef.current?.focus();
        }
    }, [attachment]);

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
                        {brief.title}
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
                <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-5 py-6">
                    {messages.map((message) => (
                        <ChatMessage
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
                            attachment={
                                message.candidateId
                                    ? attachments.get(message.candidateId)
                                    : undefined
                            }
                        />
                    ))}
                    {getBriefProgress(brief) === 7 &&
                        onFindCandidates &&
                        onOpenCreateJob && (
                            <BriefCompleteOptions
                                onFindCandidates={onFindCandidates}
                                onOpenCreateJob={onOpenCreateJob}
                            />
                        )}
                    <div ref={endRef} />
                </div>
            </div>

            <form
                onSubmit={(event) => void handleSubmit(event)}
                className="mx-auto w-full max-w-3xl shrink-0 px-5 pt-2 pb-10"
            >
                <div className="flex min-h-chat-input flex-col gap-2 rounded-chat-input bg-surface-raised px-3 py-2 focus-within:ring-2 focus-within:ring-base-turquoise focus-within:ring-offset-2 focus-within:ring-offset-surface-page">
                    {attachment && (
                        <CandidateAttachmentCard attachment={attachment} />
                    )}
                    <div className="flex items-end gap-2">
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
                            placeholder="Deskripsikan proyek anda"
                            aria-label="Deskripsikan proyek anda"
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
                </div>
            </form>
        </div>
    );
}
