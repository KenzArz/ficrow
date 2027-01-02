import { ArrowLeft, ArrowUp, MessageSquare } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type {
    AppUser,
    JobApplication,
    JobChatMessage,
    JobPost,
} from '@/types/models';

type JobChatSidebarProps = {
    job: JobPost;
    currentUser: AppUser;
    messages: JobChatMessage[];
    usersById: Map<string, AppUser>;
    applications: JobApplication[];
    selectedFreelancerId: string | null;
    onSelectFreelancer: (freelancerId: string | null) => void;
    onSend: (freelancerId: string, content: string) => Promise<string | null>;
    onCreateRoom: (freelancerId: string) => Promise<string | null>;
};

export function JobChatSidebar({
    job,
    currentUser,
    messages,
    usersById,
    applications,
    selectedFreelancerId,
    onSelectFreelancer,
    onSend,
    onCreateRoom,
}: JobChatSidebarProps) {
    const isClient = currentUser.role === 'Klien';
    const activeFreelancerId = isClient ? selectedFreelancerId : currentUser.id;
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [creatingRoom, setCreatingRoom] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const endRef = useRef<HTMLDivElement>(null);

    const contactIds = new Set<string>();

    if (isClient) {
        for (const application of applications) {
            contactIds.add(application.freelancerId);
        }

        for (const message of messages) {
            contactIds.add(message.freelancerId);
        }
    }

    type ChatContact = {
        freelancerId: string;
        user: AppUser;
        lastMessage: JobChatMessage | null;
    };

    const contacts: ChatContact[] = Array.from(contactIds)
        .map((freelancerId): ChatContact | null => {
            const user = usersById.get(freelancerId);

            if (!user) {
                return null;
            }

            const threadMessages = messages.filter(
                (message) => message.freelancerId === freelancerId,
            );
            const lastMessage = threadMessages.at(-1) ?? null;

            return { freelancerId, user, lastMessage };
        })
        .filter((contact): contact is ChatContact => contact !== null)
        .sort((first, second) => {
            const firstTime = first.lastMessage?.createdAt ?? '';
            const secondTime = second.lastMessage?.createdAt ?? '';

            if (firstTime !== secondTime) {
                return secondTime.localeCompare(firstTime);
            }

            return first.user.fullName.localeCompare(
                second.user.fullName,
                'id',
            );
        });

    const counterpartId = isClient ? activeFreelancerId : job.clientId;
    const counterpart = counterpartId
        ? usersById.get(counterpartId)
        : undefined;
    const threadMessages = activeFreelancerId
        ? messages.filter(
              (message) => message.freelancerId === activeFreelancerId,
          )
        : [];
    const showConversationList = isClient && activeFreelancerId === null;
    const acceptedApplication = activeFreelancerId
        ? applications.find(
              (application) =>
                  application.freelancerId === activeFreelancerId &&
                  application.status === 'Diterima' &&
                  application.roomId !== null,
          )
        : undefined;

    useEffect(() => {
        setText('');
        setError(null);
    }, [activeFreelancerId]);

    useEffect(() => {
        endRef.current?.scrollIntoView({ block: 'end' });
    }, [threadMessages.length, activeFreelancerId]);

    const canSend =
        activeFreelancerId !== null && text.trim().length > 0 && !sending;

    async function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ): Promise<void> {
        event.preventDefault();

        const content = text.trim();

        if (!content || sending || !activeFreelancerId) {
            return;
        }

        setSending(true);
        setError(null);

        try {
            const sendError = await onSend(activeFreelancerId, content);

            if (sendError) {
                setError(sendError);

                return;
            }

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

    async function handleCreateRoom(): Promise<void> {
        if (!activeFreelancerId || creatingRoom) {
            return;
        }

        setCreatingRoom(true);
        setError(null);

        try {
            const createError = await onCreateRoom(activeFreelancerId);

            if (createError) {
                setError(createError);
            }
        } finally {
            setCreatingRoom(false);
        }
    }

    return (
        <div className="flex h-[540px] flex-col overflow-hidden rounded-card bg-surface-elevated">
            {showConversationList ? (
                <header className="flex min-h-16 shrink-0 items-center gap-2 border-b border-border-default px-4 py-3">
                    <MessageSquare
                        aria-hidden="true"
                        className="size-5 shrink-0 text-base-turquoise"
                        strokeWidth={1.75}
                    />
                    <div className="min-w-0">
                        <h2 className="text-body font-semibold text-text-primary">
                            Chat
                        </h2>
                        <p className="truncate text-caption text-text-secondary">
                            Percakapan langsung dengan freelancer
                        </p>
                    </div>
                </header>
            ) : (
                <header className="flex min-h-16 shrink-0 items-center gap-2 border-b border-border-default px-3 py-2">
                    {isClient && (
                        <IconButton
                            aria-label="Kembali ke daftar chat"
                            size="sm"
                            onClick={() => onSelectFreelancer(null)}
                        >
                            <ArrowLeft
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.75}
                            />
                        </IconButton>
                    )}
                    {counterpart && (
                        <Avatar
                            src={counterpart.avatarUrl}
                            alt=""
                            name={counterpart.fullName}
                            size="sm"
                        />
                    )}
                    <div className="min-w-0 flex-1">
                        <h2 className="truncate text-small font-semibold text-text-primary">
                            {counterpart?.fullName ??
                                (isClient ? 'Freelancer' : 'Klien')}
                        </h2>
                        <p className="truncate text-caption text-text-secondary">
                            {isClient ? 'Freelancer' : 'Klien'}
                        </p>
                    </div>
                    {acceptedApplication && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="shrink-0"
                            disabled={
                                creatingRoom || activeFreelancerId === null
                            }
                            onClick={() => void handleCreateRoom()}
                        >
                            {creatingRoom ? 'Membuka...' : 'Buka Room'}
                        </Button>
                    )}
                </header>
            )}

            {showConversationList ? (
                <div className="min-h-0 flex-1 overflow-y-auto p-2">
                    {contacts.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                            <MessageSquare
                                aria-hidden="true"
                                className="size-8 text-text-muted"
                                strokeWidth={1.5}
                            />
                            <p className="mt-2 text-small text-text-secondary">
                                Belum ada percakapan.
                            </p>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-1">
                            {contacts.map((contact) => (
                                <button
                                    key={contact.freelancerId}
                                    type="button"
                                    onClick={() =>
                                        onSelectFreelancer(contact.freelancerId)
                                    }
                                    className="flex w-full items-center gap-3 rounded-sm px-2 py-2.5 text-left transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                                >
                                    <Avatar
                                        src={contact.user.avatarUrl}
                                        alt=""
                                        name={contact.user.fullName}
                                        size="sm"
                                    />
                                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="flex items-center justify-between gap-2">
                                            <span className="truncate text-small font-medium text-text-primary">
                                                {contact.user.fullName}
                                            </span>
                                            {contact.lastMessage && (
                                                <span className="shrink-0 text-caption text-text-muted">
                                                    {formatRelativeTime(
                                                        contact.lastMessage
                                                            .createdAt,
                                                    )}
                                                </span>
                                            )}
                                        </span>
                                        <span className="truncate text-caption text-text-secondary">
                                            {contact.lastMessage
                                                ? `${
                                                      contact.lastMessage
                                                          .senderId ===
                                                      currentUser.id
                                                          ? 'Anda: '
                                                          : ''
                                                  }${contact.lastMessage.content}`
                                                : 'Belum ada pesan'}
                                        </span>
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            ) : (
                <div
                    className="min-h-0 flex-1 overflow-y-auto bg-surface-page bg-cover bg-center px-3 py-4"
                    style={{
                        backgroundImage: "url('/images/background-chat.webp')",
                    }}
                >
                    <div className="flex flex-col gap-3">
                        {threadMessages.length === 0 ? (
                            <p className="py-8 text-center text-small text-text-secondary">
                                Belum ada pesan. Mulai percakapan tentang
                                lowongan ini.
                            </p>
                        ) : (
                            threadMessages.map((message) => {
                                const own = message.senderId === currentUser.id;

                                return (
                                    <div
                                        key={message.id}
                                        className={cn(
                                            'flex flex-col gap-1',
                                            own ? 'items-end' : 'items-start',
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                'max-w-[85%] rounded-card px-3 py-2 text-small leading-relaxed whitespace-pre-wrap',
                                                'bg-surface-raised text-text-primary',
                                            )}
                                        >
                                            {message.content}
                                        </div>
                                        <span className="text-caption text-text-muted">
                                            {formatRelativeTime(
                                                message.createdAt,
                                            )}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                        <div ref={endRef} />
                    </div>
                </div>
            )}

            {!showConversationList && (
                <>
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
                                ref={textareaRef}
                                rows={1}
                                value={text}
                                onChange={(event) =>
                                    setText(event.target.value)
                                }
                                onKeyDown={handleKeyDown}
                                placeholder="Tulis pesan..."
                                aria-label="Tulis pesan chat"
                                className="max-h-28 min-h-8 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-1 text-small leading-6 text-text-primary placeholder:text-text-muted focus:outline-none"
                            />
                            <button
                                type="submit"
                                aria-label="Kirim pesan"
                                disabled={!canSend}
                                className={cn(
                                    'inline-flex size-8 shrink-0 items-center justify-center rounded-pill transition-colors focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none disabled:cursor-not-allowed',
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
                </>
            )}
        </div>
    );
}
