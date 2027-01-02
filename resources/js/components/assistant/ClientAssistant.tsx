import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { AssistantChat } from '@/components/assistant/AssistantChat';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import type { AssistantPanelTab } from '@/components/assistant/AssistantPanel';
import { AssistantSidebar } from '@/components/assistant/AssistantSidebar';
import { BriefDraftPanel } from '@/components/assistant/BriefDraftPanel';
import { CandidatePanel } from '@/components/assistant/CandidatePanel';
import { CreateJobDialog } from '@/components/jobs/CreateJobDialog';
import { useAuth } from '@/context/AuthContext';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';
import { assistant, job as jobRoute } from '@/routes';
import { sendAssistantMessage } from '@/services/aiService';
import {
    DEFAULT_BRIEF_ID,
    getBriefById,
    getBriefs,
    getCandidates,
    getFreelancers,
    getMessages,
    getUsers,
    sendMessage,
} from '@/services/dataService';
import type {
    AppUser,
    Brief,
    Candidate,
    CandidateAttachment,
    Freelancer,
    Message,
} from '@/types/models';

export default function ClientAssistant() {
    const { url } = usePage();
    const { user } = useAuth();
    const parsedUrl = new URL(url, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const briefId = pathParts[0] === 'asisten' ? (pathParts[1] ?? null) : null;
    const initialTab: AssistantPanelTab =
        parsedUrl.searchParams.get('tab') === 'kandidat' ? 'kandidat' : 'draft';
    const initialPrompt = parsedUrl.searchParams.get('prompt') ?? '';

    const [briefs, setBriefs] = useState<Brief[]>([]);
    const [brief, setBrief] = useState<Brief | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [freelancers, setFreelancers] = useState<Freelancer[]>([]);
    const [candidates, setCandidates] = useState<Candidate[]>([]);
    const [attachment, setAttachment] = useState<CandidateAttachment | null>(
        null,
    );
    const [activeTab, setActiveTab] = useState<AssistantPanelTab>(initialTab);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
    const [createJobOpen, setCreateJobOpen] = useState(false);

    useEffect(() => {
        setActiveTab(initialTab);
        setAttachment(null);
        setCreateJobOpen(false);
    }, [briefId]);

    useEffect(() => {
        if (user && !briefId) {
            const prompt = parsedUrl.searchParams.get('prompt');
            const target = prompt
                ? `${assistant.url(DEFAULT_BRIEF_ID)}?prompt=${encodeURIComponent(prompt)}`
                : assistant.url(DEFAULT_BRIEF_ID);

            router.visit(target, { replace: true });
        }
    }, [briefId, user]);

    useEffect(() => {
        if (!briefId || !user) {
            return;
        }

        let active = true;

        void Promise.all([
            getBriefById(briefId),
            getBriefs(),
            getMessages({ briefId }),
            getUsers(),
            getFreelancers(),
            getCandidates(briefId),
        ]).then(
            ([
                briefItem,
                briefItems,
                messageItems,
                userItems,
                freelancerItems,
                candidateItems,
            ]) => {
                if (!active) {
                    return;
                }

                setBrief(briefItem);
                setBriefs(briefItems);
                setMessages(messageItems);
                setUsers(userItems);
                setFreelancers(freelancerItems);
                setCandidates(candidateItems);
            },
        );

        return () => {
            active = false;
        };
    }, [briefId, user]);

    if (!user) {
        return (
            <WorkspaceLayout>
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    if (!briefId) {
        return (
            <WorkspaceLayout>
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const freelancersById = new Map(
        freelancers.map((item) => [item.id, item] as const),
    );
    const attachments = new Map<string, CandidateAttachment>();

    for (const candidate of candidates) {
        const freelancer = freelancersById.get(candidate.freelancerId);
        const freelancerUser = usersById.get(candidate.freelancerId);

        if (freelancer && freelancerUser) {
            attachments.set(candidate.id, {
                candidateId: candidate.id,
                fullName: freelancerUser.fullName,
                avatarUrl: freelancerUser.avatarUrl,
                title: freelancer.title,
                rating: freelancer.rating,
                priceFrom: freelancer.priceFrom,
                bio: freelancer.bio,
            });
        }
    }

    function handleBriefChange(updated: Brief): void {
        setBrief(updated);
        setBriefs((current) =>
            current.map((item) => (item.id === updated.id ? updated : item)),
        );
    }

    function handleFindCandidates(): void {
        setActiveTab('kandidat');
        setIsPanelCollapsed(false);
    }

    async function handleSend(content: string): Promise<void> {
        if (!brief || !user) {
            return;
        }

        const candidateId = attachment?.candidateId ?? null;
        const message = await sendMessage({
            roomId: null,
            briefId: brief.id,
            senderType: 'user',
            senderId: user.id,
            content,
            candidateId,
        });

        setMessages((current) => [...current, message]);
        setAttachment(null);

        const response = await sendAssistantMessage({
            briefId: brief.id,
            message: content,
            candidateId,
        });
        const aiMessage = await sendMessage({
            roomId: null,
            briefId: brief.id,
            senderType: 'ai',
            senderId: null,
            content: response.message,
        });

        setMessages((current) => [...current, aiMessage]);
    }

    return (
        <>
            <Head title={brief?.title ?? 'Asisten'} />
            <WorkspaceLayout
                sidebar={
                    <AssistantSidebar
                        briefs={briefs}
                        activeBriefId={briefId}
                        onCollapse={() => setIsSidebarCollapsed(true)}
                    />
                }
                panel={
                    <AssistantPanel
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                        onCollapse={() => setIsPanelCollapsed(true)}
                    >
                        {brief && activeTab === 'draft' && (
                            <BriefDraftPanel
                                brief={brief}
                                onBriefChange={handleBriefChange}
                                onFinalize={() => setActiveTab('kandidat')}
                            />
                        )}
                        {brief && activeTab === 'kandidat' && (
                            <CandidatePanel
                                brief={brief}
                                candidates={candidates}
                                freelancersById={freelancersById}
                                usersById={usersById}
                                onAskAI={(nextAttachment) =>
                                    setAttachment(nextAttachment)
                                }
                                onCandidatesChange={setCandidates}
                                onOpenJobPost={() => setCreateJobOpen(true)}
                            />
                        )}
                    </AssistantPanel>
                }
                isSidebarCollapsed={isSidebarCollapsed}
                isPanelCollapsed={isPanelCollapsed}
            >
                {brief ? (
                    <AssistantChat
                        key={brief.id}
                        brief={brief}
                        messages={messages}
                        currentUser={user}
                        usersById={usersById}
                        attachments={attachments}
                        attachment={attachment}
                        initialPrompt={initialPrompt}
                        isSidebarCollapsed={isSidebarCollapsed}
                        isPanelCollapsed={isPanelCollapsed}
                        onExpandSidebar={() => setIsSidebarCollapsed(false)}
                        onExpandPanel={() => setIsPanelCollapsed(false)}
                        onSend={handleSend}
                        onFindCandidates={handleFindCandidates}
                        onOpenCreateJob={() => setCreateJobOpen(true)}
                    />
                ) : (
                    <div className="h-full" />
                )}
            </WorkspaceLayout>

            {brief && createJobOpen && (
                <CreateJobDialog
                    brief={brief}
                    clientId={user.id}
                    onCreated={(createdJob) => {
                        setCreateJobOpen(false);
                        router.visit(jobRoute.url(createdJob.id));
                    }}
                    onClose={() => setCreateJobOpen(false)}
                />
            )}
        </>
    );
}
