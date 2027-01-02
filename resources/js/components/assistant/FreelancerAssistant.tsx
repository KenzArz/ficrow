import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { FreelancerAssistantChat } from '@/components/assistant/FreelancerAssistantChat';
import { FreelancerAssistantSidebar } from '@/components/assistant/FreelancerAssistantSidebar';
import { FreelancerJobPanel } from '@/components/assistant/FreelancerJobPanel';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';
import { assistant, room as roomRoute } from '@/routes';
import { searchOpenJobs } from '@/services/aiService';
import {
    createApplication,
    createFreelancerChat,
    createJobRoom,
    getApplications,
    getFreelancerChatById,
    getFreelancerChats,
    getFreelancerJobChatMessages,
    getJobPosts,
    getMessages,
    getUsers,
    sendJobChatMessage,
    sendMessage,
} from '@/services/dataService';
import type {
    AppUser,
    FreelancerChat,
    JobApplication,
    JobChatMessage,
    JobPost,
    Message,
} from '@/types/models';

export default function FreelancerAssistant() {
    const { url } = usePage();
    const { user } = useAuth();
    const parsedUrl = new URL(url, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const chatId = pathParts[0] === 'asisten' ? (pathParts[1] ?? null) : null;

    const [chats, setChats] = useState<FreelancerChat[]>([]);
    const [chat, setChat] = useState<FreelancerChat | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [jobs, setJobs] = useState<JobPost[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [applications, setApplications] = useState<JobApplication[]>([]);
    const [jobChatMessages, setJobChatMessages] = useState<JobChatMessage[]>(
        [],
    );
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [chatError, setChatError] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [isCreatingChat, setIsCreatingChat] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
    const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!user) {
            return;
        }

        const actor = user;
        let active = true;

        setIsLoading(true);
        setLoadError(null);
        setChatError(null);
        setActionError(null);
        setChat(null);
        setMessages([]);
        setIsPanelCollapsed(false);
        setSelectedJobId(null);

        async function load(): Promise<void> {
            try {
                const [
                    chatItems,
                    jobItems,
                    userItems,
                    applicationsResult,
                    jobChatMessagesResult,
                ] = await Promise.all([
                    getFreelancerChats(actor.id),
                    getJobPosts(),
                    getUsers(),
                    getApplications({
                        actorId: actor.id,
                        role: 'Freelancer',
                    }),
                    getFreelancerJobChatMessages(actor.id),
                ]);

                if (!active) {
                    return;
                }

                if (!applicationsResult.success) {
                    throw new Error(applicationsResult.error.message);
                }

                if (!jobChatMessagesResult.success) {
                    throw new Error(jobChatMessagesResult.error.message);
                }

                setChats(chatItems);
                setJobs(jobItems);
                setUsers(userItems);
                setApplications(applicationsResult.data);
                setJobChatMessages(jobChatMessagesResult.data);

                if (chatId) {
                    const chatItem = await getFreelancerChatById(
                        chatId,
                        actor.id,
                    );

                    if (!active) {
                        return;
                    }

                    if (!chatItem) {
                        setChatError('Chat tidak ditemukan.');

                        return;
                    }

                    const messageItems = await getMessages({ chatId });

                    if (!active) {
                        return;
                    }

                    setChat(chatItem);
                    setMessages(messageItems);
                }
            } catch (error: unknown) {
                if (!active) {
                    return;
                }

                setLoadError(
                    error instanceof Error
                        ? error.message
                        : 'Gagal memuat data.',
                );
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        }

        void load();

        return () => {
            active = false;
        };
    }, [user, chatId, reloadKey]);

    if (!user) {
        return (
            <WorkspaceLayout isPanelCollapsed>
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    const jobsById = new Map(jobs.map((job) => [job.id, job] as const));
    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const applicationsByJobId = new Map(
        applications.map((application) => [application.jobId, application]),
    );
    const latestAiMessage = [...messages]
        .reverse()
        .find((message) => message.senderType === 'ai');
    const recommendedJobs = (latestAiMessage?.jobIds ?? [])
        .map((jobId) => jobsById.get(jobId))
        .filter((job): job is JobPost => Boolean(job));
    const showPanel = chat !== null && messages.length > 0;

    async function handleApplyJob(
        jobId: string,
        proposedAmount: number,
    ): Promise<string | null> {
        if (!user) {
            return 'Terjadi kesalahan.';
        }

        const result = await createApplication({
            jobId,
            freelancerId: user.id,
            proposedAmount,
        });

        if (!result.success) {
            return result.error.message;
        }

        setApplications((current) => [...current, result.data]);

        return null;
    }

    async function handleSendJobChatMessage(
        jobId: string,
        content: string,
    ): Promise<string | null> {
        if (!user) {
            return 'Terjadi kesalahan.';
        }

        const result = await sendJobChatMessage({
            jobId,
            freelancerId: user.id,
            senderId: user.id,
            content,
        });

        if (!result.success) {
            return result.error.message;
        }

        setJobChatMessages((current) => [...current, result.data]);

        return null;
    }

    async function handleCreateRoom(jobId: string): Promise<string | null> {
        if (!user) {
            return 'Terjadi kesalahan.';
        }

        const result = await createJobRoom({
            jobId,
            freelancerId: user.id,
            actorId: user.id,
            actorRole: 'Freelancer',
        });

        if (!result.success) {
            return result.error.message;
        }

        router.visit(roomRoute.url(result.data.room.id));

        return null;
    }

    async function handleNewChat(): Promise<void> {
        if (!user || isCreatingChat) {
            return;
        }

        setIsCreatingChat(true);
        setActionError(null);

        try {
            const created = await createFreelancerChat({
                freelancerId: user.id,
            });

            setChats((current) => [created, ...current]);
            router.visit(assistant.url(created.id));
        } catch (error: unknown) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : 'Gagal membuat chat baru.',
            );
        } finally {
            setIsCreatingChat(false);
        }
    }

    async function handleSend(content: string): Promise<void> {
        if (!user) {
            return;
        }

        setActionError(null);

        try {
            let activeChat = chat;

            if (!activeChat) {
                const createdChat = await createFreelancerChat({
                    freelancerId: user.id,
                });
                activeChat = createdChat;
                setChat(createdChat);
                setChats((current) => [createdChat, ...current]);
            }

            const activeChatId = activeChat.id;
            const userMessage = await sendMessage({
                chatId: activeChatId,
                senderType: 'user',
                senderId: user.id,
                content,
            });
            setMessages((current) => [...current, userMessage]);

            const result = await searchOpenJobs({ query: content });
            let aiContent: string;
            let jobIds: string[] | undefined;

            if (result.success) {
                const matchedJobs = result.data.jobs;
                jobIds =
                    matchedJobs.length > 0
                        ? matchedJobs.map((job) => job.id)
                        : undefined;
                aiContent =
                    matchedJobs.length > 0
                        ? `Saya menemukan ${matchedJobs.length} lowongan yang sedang terbuka. Daftarnya tersedia di panel kanan.`
                        : 'Belum ada lowongan terbuka yang cocok dengan pencarian Anda.';

                setSelectedJobId(null);

                if (matchedJobs.length > 0) {
                    setIsPanelCollapsed(false);
                    setJobs((current) => {
                        const next = new Map(
                            current.map((job) => [job.id, job] as const),
                        );

                        for (const job of matchedJobs) {
                            next.set(job.id, job);
                        }

                        return Array.from(next.values());
                    });
                }
            } else {
                aiContent = `Maaf, pencarian lowongan gagal: ${result.error.message}`;
            }

            const aiMessage = await sendMessage({
                chatId: activeChatId,
                senderType: 'ai',
                senderId: null,
                content: aiContent,
                ...(jobIds ? { jobIds } : {}),
            });
            setMessages((current) => [...current, aiMessage]);

            const updatedChats = await getFreelancerChats(user.id);
            setChats(updatedChats);
            setChat(
                updatedChats.find((item) => item.id === activeChatId) ??
                    activeChat,
            );
        } catch (error: unknown) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : 'Gagal mengirim pesan.',
            );
        }
    }

    return (
        <>
            <Head title={chat?.title ?? 'Asisten'} />
            <WorkspaceLayout
                sidebar={
                    <FreelancerAssistantSidebar
                        chats={chats}
                        activeChatId={chat?.id ?? chatId}
                        isCreatingChat={isCreatingChat}
                        onCollapse={() => setIsSidebarCollapsed(true)}
                        onNewChat={() => void handleNewChat()}
                    />
                }
                panel={
                    showPanel ? (
                        <FreelancerJobPanel
                            jobs={recommendedJobs}
                            usersById={usersById}
                            applicationsByJobId={applicationsByJobId}
                            jobChatMessages={jobChatMessages}
                            currentUserId={user.id}
                            selectedJobId={selectedJobId}
                            onSelectJob={setSelectedJobId}
                            onBack={() => setSelectedJobId(null)}
                            onApply={handleApplyJob}
                            onSendJobChatMessage={handleSendJobChatMessage}
                            onCreateRoom={handleCreateRoom}
                            onCollapse={() => setIsPanelCollapsed(true)}
                        />
                    ) : undefined
                }
                isSidebarCollapsed={isSidebarCollapsed}
                isPanelCollapsed={isPanelCollapsed || !showPanel}
                panelMode="split"
            >
                {isLoading ? (
                    <div
                        role="status"
                        className="flex h-full items-center justify-center text-small text-text-secondary"
                    >
                        Memuat chat...
                    </div>
                ) : loadError ? (
                    <div
                        role="alert"
                        className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center"
                    >
                        <p className="text-small text-semantic-error-shade">
                            {loadError}
                        </p>
                        <Button
                            variant="outlineNeutral"
                            size="sm"
                            onClick={() => setReloadKey((value) => value + 1)}
                        >
                            Coba lagi
                        </Button>
                    </div>
                ) : chatError ? (
                    <div
                        role="alert"
                        className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center"
                    >
                        <h2 className="font-heading text-h4 font-semibold text-text-primary">
                            Chat tidak ditemukan
                        </h2>
                        <p className="text-small text-text-secondary">
                            {chatError}
                        </p>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => void handleNewChat()}
                        >
                            Chat Baru
                        </Button>
                    </div>
                ) : (
                    <FreelancerAssistantChat
                        chat={chat}
                        messages={messages}
                        currentUser={user}
                        isSidebarCollapsed={isSidebarCollapsed}
                        hasPanel={showPanel}
                        isPanelCollapsed={isPanelCollapsed}
                        error={actionError}
                        onExpandSidebar={() => setIsSidebarCollapsed(false)}
                        onExpandPanel={() => setIsPanelCollapsed(false)}
                        onSend={handleSend}
                    />
                )}
            </WorkspaceLayout>
        </>
    );
}
