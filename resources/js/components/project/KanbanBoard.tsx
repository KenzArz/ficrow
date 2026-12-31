import {
    ChevronDown,
    Expand,
    Eye,
    FolderCheck,
    Lock,
    Plus,
    Shrink,
} from 'lucide-react';
import { useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { AddTaskDialog } from '@/components/project/AddTaskDialog';
import { TaskStatusIcon } from '@/components/project/TaskStatusIcon';
import { DropdownMenu } from '@/components/ui/DropdownMenu';
import { cn } from '@/lib/utils';
import {
    getPaymentSummary,
    getTasksByStatus,
    isFinalDeliverable,
    isPreviewDeliverable,
    sortKanbanTasks,
    taskStatusOrder,
} from '@/lib/kanban';
import type { TaskSort } from '@/lib/kanban';
import { FinalCard } from '@/components/project/FinalCard';
import { PreviewCard } from '@/components/project/PreviewCard';
import { TaskCard } from '@/components/project/TaskCard';
import type {
    AppUser,
    Deliverable,
    FinalDeliverable,
    KanbanTask,
    PreviewDeliverable,
    ProjectPayment,
    TaskAttachment,
    TaskStatus,
} from '@/types/models';

type BoardColumnId = TaskStatus | 'Preview' | 'Final';

const boardColumnOrder: BoardColumnId[] = [
    ...taskStatusOrder,
    'Preview',
    'Final',
];

const columnLabels: Record<BoardColumnId, string> = {
    Backlog: 'Backlog',
    Todo: 'Todo',
    'In Progress': 'In Progress',
    Done: 'Done',
    Preview: 'Preview',
    Final: 'Final',
};

const sortLabels: Record<TaskSort, string> = {
    revisi: 'Revisi',
    tenggat: 'Tenggat',
    prioritas: 'Prioritas',
};

const sortOptions: TaskSort[] = ['revisi', 'tenggat', 'prioritas'];

function ColumnIcon({ id }: { id: BoardColumnId }) {
    if (id === 'Preview') {
        return (
            <Eye
                aria-hidden="true"
                className="size-4 shrink-0 text-text-primary"
                strokeWidth={1.75}
            />
        );
    }

    if (id === 'Final') {
        return (
            <FolderCheck
                aria-hidden="true"
                className="size-4 shrink-0 text-text-primary"
                strokeWidth={1.75}
            />
        );
    }

    return <TaskStatusIcon status={id} />;
}

type KanbanColumnProps = {
    id: BoardColumnId;
    count: number;
    isCollapsed: boolean;
    hasContent: boolean;
    onToggle: () => void;
    onAdd?: () => void;
    isDragOver?: boolean;
    onDragOverColumn?: (event: DragEvent<HTMLElement>) => void;
    onDragLeaveColumn?: (event: DragEvent<HTMLElement>) => void;
    onDropColumn?: (event: DragEvent<HTMLElement>) => void;
    children: ReactNode;
};

function KanbanColumn({
    id,
    count,
    isCollapsed,
    hasContent,
    onToggle,
    onAdd,
    isDragOver = false,
    onDragOverColumn,
    onDragLeaveColumn,
    onDropColumn,
    children,
}: KanbanColumnProps) {
    const label = columnLabels[id];

    if (isCollapsed) {
        return (
            <button
                type="button"
                aria-expanded="false"
                aria-label={`Buka kolom ${label}`}
                onClick={onToggle}
                className="flex h-full w-[60px] shrink-0 flex-col items-center gap-2.5 rounded-card border border-border-default bg-surface-elevated px-2 py-3 text-text-primary transition-colors hover:bg-surface-raised focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-page focus-visible:outline-none"
            >
                <span className="flex size-6 shrink-0 items-center justify-center">
                    <ColumnIcon id={id} />
                </span>
                <span className="text-small font-semibold tracking-wide [writing-mode:vertical-rl]">
                    {label}
                </span>
                <span className="text-caption text-text-secondary">
                    {count}
                </span>
                <span className="inline-flex size-6 items-center justify-center rounded-pill text-text-secondary">
                    <Expand
                        aria-hidden="true"
                        className="size-3.5"
                        strokeWidth={1.75}
                    />
                </span>
            </button>
        );
    }

    return (
        <section
            aria-label={`Kolom ${label}`}
            onDragOver={onDragOverColumn}
            onDragLeave={onDragLeaveColumn}
            onDrop={onDropColumn}
            className={cn(
                'flex h-full w-[300px] shrink-0 flex-col overflow-hidden rounded-card border border-border-default bg-surface-elevated',
                isDragOver && 'border-base-turquoise',
            )}
        >
            <header className="flex shrink-0 items-center gap-2 border-b border-border-default py-3 pr-3 pl-4">
                <ColumnIcon id={id} />
                <h3 className="text-small font-semibold text-text-primary">
                    {label}
                </h3>
                <span className="text-caption text-text-secondary">
                    {count}
                </span>
                <div className="ml-auto flex shrink-0 items-center gap-1">
                    <button
                        type="button"
                        aria-expanded="true"
                        aria-label={`Lipat kolom ${label}`}
                        onClick={onToggle}
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-pill text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                    >
                        <Shrink
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                    </button>
                    {onAdd && (
                        <button
                            type="button"
                            aria-label={`Tambah tugas di kolom ${label}`}
                            onClick={onAdd}
                            className="inline-flex size-6 shrink-0 items-center justify-center rounded-pill text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                        >
                            <Plus
                                aria-hidden="true"
                                className="size-4"
                                strokeWidth={1.75}
                            />
                        </button>
                    )}
                </div>
            </header>

            <div className="flex min-h-0 flex-1 [scrollbar-gutter:stable] flex-col overflow-y-auto p-3 pr-1 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-pill [&::-webkit-scrollbar-thumb]:bg-neutral-500 [&::-webkit-scrollbar-track]:bg-transparent">
                {hasContent && (
                    <div className="flex flex-col gap-3">{children}</div>
                )}
                {onAdd && (
                    <button
                        type="button"
                        onClick={onAdd}
                        className="mt-2 inline-flex shrink-0 items-center gap-1.5 self-start rounded-sm px-2 py-1.5 text-left text-small font-medium text-text-secondary transition-colors hover:bg-surface-raised hover:text-text-primary focus-visible:ring-2 focus-visible:ring-base-turquoise focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none"
                    >
                        <Plus
                            aria-hidden="true"
                            className="size-4 shrink-0"
                            strokeWidth={1.75}
                        />
                        Tambah tugas baru
                    </button>
                )}
            </div>
        </section>
    );
}

type KanbanBoardProps = {
    projectDeadline: string;
    tasks: KanbanTask[];
    deliverables: Deliverable[];
    payment: ProjectPayment | null;
    usersById: Map<string, AppUser>;
    coverImageUrl: string;
    canEdit: boolean;
    selectedTaskId: string | null;
    onSelectTask: (taskId: string) => void;
    onMoveTask: (taskId: string, status: TaskStatus) => Promise<void>;
    onCreateTask: (input: {
        title: string;
        description: string;
        status: TaskStatus;
        priority: KanbanTask['priority'];
        dueDate: string | null;
        labels: string[];
        checklist: Array<{ text: string; done: boolean }>;
        links: Array<{ title: string; url: string }>;
        attachments: Array<Omit<TaskAttachment, 'id'>>;
    }) => Promise<KanbanTask | null>;
    onViewPreview: (deliverable: PreviewDeliverable) => void;
    onOpenFinal: (deliverable: FinalDeliverable) => void;
    onPayFinal: () => void;
};

export function KanbanBoard({
    projectDeadline,
    tasks,
    deliverables,
    payment,
    usersById,
    coverImageUrl,
    canEdit,
    selectedTaskId,
    onSelectTask,
    onMoveTask,
    onCreateTask,
    onViewPreview,
    onOpenFinal,
    onPayFinal,
}: KanbanBoardProps) {
    const [sortBy, setSortBy] = useState<TaskSort>('revisi');
    const [collapsedColumns, setCollapsedColumns] = useState<
        Partial<Record<BoardColumnId, boolean>>
    >({});
    const [addTaskStatus, setAddTaskStatus] = useState<TaskStatus | null>(null);
    const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
    const [dragOverColumn, setDragOverColumn] = useState<BoardColumnId | null>(
        null,
    );

    const sortedTasks = sortKanbanTasks(tasks, sortBy);
    const tasksByColumn: Record<TaskStatus, KanbanTask[]> = {
        Backlog: getTasksByStatus(sortedTasks, 'Backlog'),
        Todo: getTasksByStatus(sortedTasks, 'Todo'),
        'In Progress': getTasksByStatus(sortedTasks, 'In Progress'),
        Done: getTasksByStatus(sortedTasks, 'Done'),
    };
    const previewDeliverables = deliverables.filter(isPreviewDeliverable);
    const finalDeliverable = deliverables.find(isFinalDeliverable) ?? null;
    const isPaidOff = getPaymentSummary(payment).isPaidOff;
    const counts: Record<BoardColumnId, number> = {
        Backlog: tasksByColumn.Backlog.length,
        Todo: tasksByColumn.Todo.length,
        'In Progress': tasksByColumn['In Progress'].length,
        Done: tasksByColumn.Done.length,
        Preview: previewDeliverables.length,
        Final: finalDeliverable ? 1 : 0,
    };

    function toggleColumn(columnId: BoardColumnId): void {
        setCollapsedColumns((current) => ({
            ...current,
            [columnId]: !current[columnId],
        }));
    }

    return (
        <section className="flex h-[calc(100svh-var(--layout-workspace-header-height)-1.5rem)] shrink-0 flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-heading text-h5 font-semibold text-text-primary">
                    Papan Tugas
                </h2>

                {canEdit ? (
                    <DropdownMenu
                        label={`Urutkan tugas, ${sortLabels[sortBy]}`}
                        align="end"
                        trigger={
                            <>
                                <span>Sort by: {sortLabels[sortBy]}</span>
                                <ChevronDown
                                    aria-hidden="true"
                                    className="size-3.5"
                                    strokeWidth={1.75}
                                />
                            </>
                        }
                        triggerClassName="gap-2 text-small font-medium text-text-primary"
                        items={sortOptions.map((option) => ({
                            label: sortLabels[option],
                            onSelect: () => setSortBy(option),
                        }))}
                    />
                ) : (
                    <span className="inline-flex items-center gap-2 text-small text-text-secondary">
                        <Lock
                            aria-hidden="true"
                            className="size-3.5"
                            strokeWidth={1.75}
                        />
                        Dikelola oleh freelancer
                    </span>
                )}
            </div>

            <div className="-mx-6 min-h-0 flex-1 overflow-x-auto pb-1 xl:-mx-8 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-thumb]:rounded-pill [&::-webkit-scrollbar-thumb]:bg-neutral-500 hover:[&::-webkit-scrollbar-thumb]:bg-neutral-400 [&::-webkit-scrollbar-track]:bg-surface-elevated">
                <div className="flex h-full w-max min-w-full items-stretch gap-4 px-6 xl:px-8">
                    {boardColumnOrder.map((columnId) => {
                        let content: ReactNode = null;
                        let hasContent = false;
                        const isTaskColumn =
                            columnId !== 'Preview' && columnId !== 'Final';

                        if (columnId === 'Preview') {
                            hasContent = previewDeliverables.length > 0;
                            content = previewDeliverables.map((deliverable) => (
                                <PreviewCard
                                    key={deliverable.id}
                                    deliverable={deliverable}
                                    coverImageUrl={coverImageUrl}
                                    onView={onViewPreview}
                                />
                            ));
                        } else if (columnId === 'Final') {
                            hasContent = finalDeliverable !== null;
                            content = finalDeliverable ? (
                                <FinalCard
                                    deliverable={finalDeliverable}
                                    coverImageUrl={coverImageUrl}
                                    isPaidOff={isPaidOff}
                                    onPay={onPayFinal}
                                    onOpen={onOpenFinal}
                                />
                            ) : null;
                        } else {
                            const columnTasks = tasksByColumn[columnId];

                            hasContent = columnTasks.length > 0;
                            content = columnTasks.map((task) => (
                                <TaskCard
                                    key={task.id}
                                    task={task}
                                    assignee={
                                        usersById.get(task.assigneeId) ?? null
                                    }
                                    canEdit={canEdit}
                                    isSelected={selectedTaskId === task.id}
                                    onSelect={() => onSelectTask(task.id)}
                                    draggable={canEdit}
                                    onDragStart={(event) => {
                                        if (!canEdit) {
                                            return;
                                        }

                                        event.dataTransfer.setData(
                                            'text/plain',
                                            task.id,
                                        );
                                        event.dataTransfer.effectAllowed =
                                            'move';
                                        setDraggingTaskId(task.id);
                                    }}
                                    onDragEnd={() => {
                                        setDraggingTaskId(null);
                                        setDragOverColumn(null);
                                    }}
                                />
                            ));
                        }

                        return (
                            <KanbanColumn
                                key={columnId}
                                id={columnId}
                                count={counts[columnId]}
                                isCollapsed={Boolean(
                                    collapsedColumns[columnId],
                                )}
                                hasContent={hasContent}
                                onToggle={() => toggleColumn(columnId)}
                                onAdd={
                                    canEdit && isTaskColumn
                                        ? () => setAddTaskStatus(columnId)
                                        : undefined
                                }
                                isDragOver={dragOverColumn === columnId}
                                onDragOverColumn={
                                    canEdit && isTaskColumn
                                        ? (event) => {
                                              event.preventDefault();
                                              event.dataTransfer.dropEffect =
                                                  'move';
                                              setDragOverColumn(columnId);
                                          }
                                        : undefined
                                }
                                onDragLeaveColumn={
                                    canEdit && isTaskColumn
                                        ? (event) => {
                                              const next = event.relatedTarget;

                                              if (
                                                  next instanceof Node &&
                                                  event.currentTarget.contains(
                                                      next,
                                                  )
                                              ) {
                                                  return;
                                              }

                                              setDragOverColumn((current) =>
                                                  current === columnId
                                                      ? null
                                                      : current,
                                              );
                                          }
                                        : undefined
                                }
                                onDropColumn={
                                    canEdit && isTaskColumn
                                        ? (event) => {
                                              event.preventDefault();
                                              const taskId =
                                                  event.dataTransfer.getData(
                                                      'text/plain',
                                                  ) || draggingTaskId;
                                              setDragOverColumn(null);
                                              setDraggingTaskId(null);

                                              if (taskId) {
                                                  void onMoveTask(
                                                      taskId,
                                                      columnId,
                                                  );
                                              }
                                          }
                                        : undefined
                                }
                            >
                                {content}
                            </KanbanColumn>
                        );
                    })}
                </div>
            </div>

            {addTaskStatus && (
                <AddTaskDialog
                    projectDeadline={projectDeadline}
                    initialStatus={addTaskStatus}
                    onCreate={onCreateTask}
                    onClose={() => setAddTaskStatus(null)}
                />
            )}
        </section>
    );
}
