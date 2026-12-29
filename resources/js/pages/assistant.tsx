import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { AssistantChat } from '@/components/assistant/AssistantChat';
import { AssistantPanel } from '@/components/assistant/AssistantPanel';
import type { AssistantPanelTab } from '@/components/assistant/AssistantPanel';
import { AssistantSidebar } from '@/components/assistant/AssistantSidebar';
import { useAuth } from '@/context/AuthContext';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';
import { assistant } from '@/routes';
import {
    DEFAULT_BRIEF_ID,
    getBriefById,
    getBriefs,
    getMessages,
    getUsers,
    sendMessage,
} from '@/services/dataService';
import type { AppUser, Brief, Message } from '@/types/models';

export default function Assistant() {
    const { url } = usePage();
    const { user } = useAuth();
    const parsedUrl = new URL(url, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const briefId = pathParts[0] === 'asisten' ? (pathParts[1] ?? null) : null;
    const initialTab: AssistantPanelTab =
        parsedUrl.searchParams.get('tab') === 'kandidat' ? 'kandidat' : 'draft';

    const [briefs, setBriefs] = useState<Brief[]>([]);
    const [brief, setBrief] = useState<Brief | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [activeTab, setActiveTab] = useState<AssistantPanelTab>(initialTab);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

    useEffect(() => {
        setActiveTab(initialTab);
    }, [briefId]);

    useEffect(() => {
        if (user && !briefId) {
            router.visit(assistant.url(DEFAULT_BRIEF_ID), {
                replace: true,
            });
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
        ]).then(([briefItem, briefItems, messageItems, userItems]) => {
            if (!active) {
                return;
            }

            setBrief(briefItem);
            setBriefs(briefItems);
            setMessages(messageItems);
            setUsers(userItems);
        });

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

    async function handleSend(content: string): Promise<void> {
        if (!brief || !user) {
            return;
        }

        const message = await sendMessage({
            roomId: null,
            briefId: brief.id,
            senderType: 'user',
            senderId: user.id,
            content,
        });

        setMessages((current) => [...current, message]);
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
                    />
                }
                isSidebarCollapsed={isSidebarCollapsed}
                isPanelCollapsed={isPanelCollapsed}
            >
                {brief ? (
                    <AssistantChat
                        brief={brief}
                        messages={messages}
                        currentUser={user}
                        usersById={usersById}
                        isSidebarCollapsed={isSidebarCollapsed}
                        isPanelCollapsed={isPanelCollapsed}
                        onExpandSidebar={() => setIsSidebarCollapsed(false)}
                        onExpandPanel={() => setIsPanelCollapsed(false)}
                        onSend={handleSend}
                    />
                ) : (
                    <div className="h-full" />
                )}
            </WorkspaceLayout>
        </>
    );
}
