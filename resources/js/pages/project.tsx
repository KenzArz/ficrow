import { Head, router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { BoardRecommendationDialog } from '@/components/project/BoardRecommendationDialog';
import { DeliverableDialog } from '@/components/project/DeliverableDialog';
import { KanbanBoard } from '@/components/project/KanbanBoard';
import { ProjectOverview } from '@/components/project/ProjectOverview';
import { ProjectSidebar } from '@/components/project/ProjectSidebar';
import { ProjectTopbar } from '@/components/project/ProjectTopbar';
import { TaskDetailPanel } from '@/components/project/TaskDetailPanel';
import type { TaskPatch } from '@/components/project/TaskDetailPanel';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useAuth } from '@/context/AuthContext';
import WorkspaceLayout from '@/layouts/WorkspaceLayout';
import { formatCompactCurrency } from '@/lib/format';
import { getPaymentSummary, getProjectAccess } from '@/lib/kanban';
import { projects as projectsRoute, room as roomRoute } from '@/routes';
import {
    approveDeliverable,
    createTask,
    getDeliverablesByProjectId,
    getPaymentByProjectId,
    getProjectById,
    getProjects,
    getRooms,
    getTasksByProjectId,
    getUsers,
    moveTask,
    payProjectFinal,
    updateTask,
} from '@/services/dataService';
import type {
    AppUser,
    Deliverable,
    KanbanTask,
    Project,
    ProjectPayment,
    Room,
    TaskAttachment,
    TaskPriority,
    TaskStatus,
} from '@/types/models';

export default function ProjectPage() {
    const { url } = usePage();
    const { user } = useAuth();
    const parsedUrl = new URL(url, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const projectId = pathParts[0] === 'proyek' ? (pathParts[1] ?? null) : null;

    const [project, setProject] = useState<Project | null>(null);
    const [tasks, setTasks] = useState<KanbanTask[]>([]);
    const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
    const [payment, setPayment] = useState<ProjectPayment | null>(null);
    const [users, setUsers] = useState<AppUser[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [room, setRoom] = useState<Room | null>(null);
    const [selectedDeliverable, setSelectedDeliverable] =
        useState<Deliverable | null>(null);
    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
    const [isPanelCollapsed, setIsPanelCollapsed] = useState(true);
    const [aiDialogOpen, setAiDialogOpen] = useState(false);

    useEffect(() => {
        setProject(null);
        setSelectedDeliverable(null);
        setPaymentDialogOpen(false);
        setSelectedTaskId(null);
        setIsPanelCollapsed(true);
        setAiDialogOpen(false);

        if (!projectId || !user) {
            return;
        }

        let active = true;

        void Promise.all([
            getProjectById(projectId),
            getTasksByProjectId(projectId),
            getDeliverablesByProjectId(projectId),
            getPaymentByProjectId(projectId),
            getUsers(),
            getProjects(),
            getRooms({ userId: user.id }),
        ]).then(
            ([
                projectItem,
                taskItems,
                deliverableItems,
                paymentItem,
                userItems,
                projectItems,
                roomItems,
            ]) => {
                if (!active) {
                    return;
                }

                if (!projectItem || !getProjectAccess(user, projectItem)) {
                    router.visit(projectsRoute.url(), { replace: true });

                    return;
                }

                setProject(projectItem);
                setTasks(taskItems);
                setDeliverables(deliverableItems);
                setPayment(paymentItem);
                setUsers(userItems);
                setProjects(projectItems);
                setRoom(
                    roomItems.find(
                        (item) => item.projectId === projectItem.id,
                    ) ?? null,
                );
            },
        );

        return () => {
            active = false;
        };
    }, [projectId, user]);

    if (!user || !projectId || !project) {
        return (
            <WorkspaceLayout
                isSidebarCollapsed={isSidebarCollapsed}
                isPanelCollapsed
            >
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    const usersById = new Map(users.map((item) => [item.id, item] as const));
    const isClient = user.role === 'Klien';
    const counterpart = usersById.get(
        isClient ? project.freelancerId : project.clientId,
    );

    if (!counterpart) {
        return (
            <WorkspaceLayout
                isSidebarCollapsed={isSidebarCollapsed}
                isPanelCollapsed
            >
                <div className="h-full" />
            </WorkspaceLayout>
        );
    }

    const canEdit = getProjectAccess(user, project) === 'edit';
    const otherProjects = projects.filter(
        (item) =>
            item.id !== project.id &&
            (isClient
                ? item.clientId === user.id
                : item.freelancerId === user.id),
    );
    const paymentSummary = getPaymentSummary(payment);
    const selectedTask =
        tasks.find((task) => task.id === selectedTaskId) ?? null;

    function handleSelectTask(taskId: string): void {
        setSelectedTaskId(taskId);
        setIsPanelCollapsed(false);
    }

    async function handleUpdateTask(
        taskId: string,
        patch: TaskPatch,
    ): Promise<void> {
        if (!user) {
            return;
        }

        const updated = await updateTask(taskId, patch, user.id);

        if (updated) {
            setTasks((current) =>
                current.map((task) => (task.id === taskId ? updated : task)),
            );
        }
    }

    async function handleMoveTask(
        taskId: string,
        status: TaskStatus,
    ): Promise<void> {
        if (!user) {
            return;
        }

        const updated = await moveTask(taskId, status, user.id);

        if (updated) {
            setTasks((current) =>
                current.map((task) => (task.id === taskId ? updated : task)),
            );
        }
    }

    function handleAskInChat(): void {
        if (room) {
            router.visit(roomRoute.url(room.id));
        }
    }

    async function handleConfirmPayment(): Promise<void> {
        setPaymentDialogOpen(false);

        if (!project) {
            return;
        }

        const updated = await payProjectFinal(project.id);

        if (updated) {
            setPayment(updated);
            setProject((current) =>
                current ? { ...current, status: 'Selesai' } : current,
            );
        }
    }

    async function handleApproveDeliverable(
        deliverableId: string,
    ): Promise<void> {
        const result = await approveDeliverable(deliverableId);

        if (result) {
            setDeliverables((current) =>
                current.map((item) =>
                    item.id === deliverableId ? result.deliverable : item,
                ),
            );
            setProject(result.project);
            setSelectedDeliverable(result.deliverable);
        }
    }

    async function handleCreateTask(input: {
        title: string;
        description: string;
        status: TaskStatus;
        priority: TaskPriority;
        dueDate: string | null;
        labels: string[];
        checklist: Array<{ text: string; done: boolean }>;
        links: Array<{ title: string; url: string }>;
        attachments: Array<Omit<TaskAttachment, 'id'>>;
    }): Promise<KanbanTask | null> {
        if (!project || !user) {
            return null;
        }

        const created = await createTask({
            projectId: project.id,
            title: input.title,
            description: input.description,
            status: input.status,
            priority: input.priority,
            dueDate: input.dueDate,
            labels: input.labels,
            checklist: input.checklist,
            links: input.links,
            attachments: input.attachments,
            assigneeId: project.freelancerId,
            actorId: user.id,
        });

        if (created) {
            setTasks((current) => [...current, created]);
        }

        return created;
    }

    return (
        <>
            <Head title={project.title} />
            <WorkspaceLayout
                sidebar={
                    <ProjectSidebar
                        project={project}
                        otherProjects={otherProjects}
                        room={room}
                        counterpart={counterpart}
                        onCollapse={() => setIsSidebarCollapsed(true)}
                    />
                }
                isSidebarCollapsed={isSidebarCollapsed}
                panel={
                    selectedTask ? (
                        <TaskDetailPanel
                            task={selectedTask}
                            project={project}
                            usersById={usersById}
                            canEdit={canEdit}
                            hasRoom={Boolean(room)}
                            onClose={() => setIsPanelCollapsed(true)}
                            onAskInChat={handleAskInChat}
                            onUpdateTask={handleUpdateTask}
                            onTaskReplaced={(replaced) =>
                                setTasks((current) =>
                                    current.map((item) =>
                                        item.id === replaced.id
                                            ? replaced
                                            : item,
                                    ),
                                )
                            }
                        />
                    ) : null
                }
                isPanelCollapsed={isPanelCollapsed || !selectedTask}
            >
                <ProjectTopbar
                    project={project}
                    canEdit={canEdit}
                    isSidebarCollapsed={isSidebarCollapsed}
                    room={room}
                    onExpandSidebar={() => setIsSidebarCollapsed(false)}
                    onOpenAiRecommendation={() => setAiDialogOpen(true)}
                />

                <div
                    className="flex min-h-0 flex-1 [scrollbar-width:none] flex-col gap-6 overflow-y-auto bg-[length:526px_526px] bg-[position:3px_-410.5px] bg-repeat px-6 pt-6 xl:px-8 [&::-webkit-scrollbar]:hidden"
                    style={{
                        backgroundImage: "url('/images/kanban-pattern.webp')",
                    }}
                >
                    <ProjectOverview
                        project={project}
                        tasks={tasks}
                        deliverables={deliverables}
                        payment={payment}
                        counterpart={counterpart}
                        isClient={isClient}
                    />

                    <KanbanBoard
                        projectDeadline={project.deadline}
                        tasks={tasks}
                        deliverables={deliverables}
                        payment={payment}
                        usersById={usersById}
                        coverImageUrl={project.coverImageUrl}
                        canEdit={canEdit}
                        selectedTaskId={selectedTaskId}
                        onSelectTask={handleSelectTask}
                        onMoveTask={handleMoveTask}
                        onCreateTask={handleCreateTask}
                        onViewPreview={setSelectedDeliverable}
                        onOpenFinal={setSelectedDeliverable}
                        onPayFinal={() => setPaymentDialogOpen(true)}
                    />
                </div>
            </WorkspaceLayout>

            <DeliverableDialog
                deliverable={selectedDeliverable}
                coverImageUrl={project.coverImageUrl}
                canApprove={isClient}
                onApprove={handleApproveDeliverable}
                onClose={() => setSelectedDeliverable(null)}
            />

            <BoardRecommendationDialog
                open={aiDialogOpen}
                projectId={project.id}
                onClose={() => setAiDialogOpen(false)}
            />

            <ConfirmDialog
                open={paymentDialogOpen}
                title="Simulasi Pelunasan"
                description={`Tandai pelunasan ${formatCompactCurrency(paymentSummary.remainingAmount)} sebagai dibayar untuk membuka file final? Tindakan ini hanya simulasi lokal.`}
                confirmLabel="Lunasi Sekarang"
                onConfirm={() => void handleConfirmPayment()}
                onCancel={() => setPaymentDialogOpen(false)}
            />
        </>
    );
}
