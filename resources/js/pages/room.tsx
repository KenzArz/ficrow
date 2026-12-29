import { Head, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { ContractPanel } from '@/components/room/ContractPanel';
import { RoomBriefPanel } from '@/components/room/RoomBriefPanel';
import { RoomChat } from '@/components/room/RoomChat';
import { RoomPanel } from '@/components/room/RoomPanel';
import type { RoomPanelTab } from '@/components/room/RoomPanel';
import { RoomSidebar } from '@/components/room/RoomSidebar';
import { useAuth } from '@/context/AuthContext';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';
import {
    getBriefs,
    getContractByRoomId,
    getMessages,
    getProjects,
    getRoomById,
    getRooms,
    getUsers,
    markRoomRead,
    sendMessage,
} from '@/services/dataService';
import type {
    AppUser,
    Brief,
    Contract,
    Message,
    Project,
    Room,
} from '@/types/models';

export default function RoomPage() {
    const { url } = usePage();
    const { user } = useAuth();
    const parsedUrl = new URL(url, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const roomId = pathParts[0] === 'room' ? (pathParts[1] ?? null) : null;
    const initialTab: RoomPanelTab =
        parsedUrl.searchParams.get('tab') === 'kontrak' ? 'kontrak' : 'brief';

    const [rooms, setRooms] = useState<Room[]>([]);
    const [room, setRoom] = useState<Room | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [project, setProject] = useState<Project | null>(null);
    const [brief, setBrief] = useState<Brief | null>(null);
    const [contract, setContract] = useState<Contract | null>(null);
    const [activeTab, setActiveTab] = useState<RoomPanelTab>(initialTab);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);

    useEffect(() => {
        setActiveTab(initialTab);
    }, [roomId]);

    useEffect(() => {
        if (!roomId || !user) {
            return;
        }

        let active = true;

        void Promise.all([
            getRoomById(roomId),
            getRooms({ userId: user.id }),
            getMessages({ roomId }),
            getUsers(),
            getContractByRoomId(roomId),
            getProjects(),
            getBriefs(),
        ]).then(
            ([
                roomItem,
                roomItems,
                messageItems,
                userItems,
                contractItem,
                projectItems,
                briefItems,
            ]) => {
                if (!active) {
                    return;
                }

                const roomProject = roomItem?.projectId
                    ? (projectItems.find(
                          (item) => item.id === roomItem.projectId,
                      ) ?? null)
                    : null;
                const roomBrief = roomProject?.briefId
                    ? (briefItems.find(
                          (item) => item.id === roomProject.briefId,
                      ) ?? null)
                    : null;

                setRoom(roomItem);
                setRooms(
                    roomItems.map((item) =>
                        item.id === roomId ? { ...item, unreadCount: 0 } : item,
                    ),
                );
                setMessages(messageItems);
                setUsers(userItems);
                setContract(contractItem);
                setProject(roomProject);
                setBrief(roomBrief);

                if (roomItem) {
                    void markRoomRead(roomId);
                }
            },
        );

        return () => {
            active = false;
        };
    }, [roomId, user]);

    if (!user || !roomId) {
        return (
            <WorkspaceLayout>
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    const usersById = new Map(users.map((item) => [item.id, item] as const));

    if (!room) {
        return (
            <WorkspaceLayout>
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    const counterpartId =
        user.role === 'Klien' ? room.freelancerId : room.clientId;
    const counterpart = usersById.get(counterpartId);
    const client = usersById.get(room.clientId);
    const freelancer = usersById.get(room.freelancerId);

    if (!counterpart || !client || !freelancer) {
        return (
            <WorkspaceLayout>
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    async function handleSend(content: string): Promise<void> {
        if (!room || !user) {
            return;
        }

        const message = await sendMessage({
            roomId: room.id,
            briefId: null,
            senderType: 'user',
            senderId: user.id,
            content,
        });

        setMessages((current) => [...current, message]);
    }

    return (
        <>
            <Head title={counterpart.fullName} />
            <WorkspaceLayout
                sidebar={
                    <RoomSidebar
                        rooms={rooms}
                        usersById={usersById}
                        activeRoomId={roomId}
                        onCollapse={() => setIsSidebarCollapsed(true)}
                    />
                }
                panel={
                    <RoomPanel
                        activeTab={activeTab}
                        onTabChange={setActiveTab}
                        onCollapse={() => setIsPanelCollapsed(true)}
                    >
                        {activeTab === 'brief' ? (
                            <RoomBriefPanel
                                room={room}
                                project={project}
                                brief={brief}
                            />
                        ) : (
                            <ContractPanel
                                contract={contract}
                                client={client}
                                freelancer={freelancer}
                                currentUser={user}
                                onContractChange={setContract}
                            />
                        )}
                    </RoomPanel>
                }
                isSidebarCollapsed={isSidebarCollapsed}
                isPanelCollapsed={isPanelCollapsed}
            >
                <RoomChat
                    room={room}
                    counterpart={counterpart}
                    messages={messages}
                    currentUser={user}
                    usersById={usersById}
                    isSidebarCollapsed={isSidebarCollapsed}
                    isPanelCollapsed={isPanelCollapsed}
                    onExpandSidebar={() => setIsSidebarCollapsed(false)}
                    onExpandPanel={() => setIsPanelCollapsed(false)}
                    onSend={handleSend}
                />
            </WorkspaceLayout>
        </>
    );
}
