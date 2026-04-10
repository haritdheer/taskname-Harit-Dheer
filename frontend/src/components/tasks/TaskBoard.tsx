import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { tasksApi } from '@/lib/api';
import { PriorityBadge } from '@/components/ui/badge';
import { STATUS_CONFIG, PRIORITY_CONFIG, ALL_STATUSES } from '@/lib/taskConfig';
import { formatDate, isOverdue, cn } from '@/lib/utils';
import type { Task, TaskStatus, User } from '@/types';

interface TaskCardProps {
  task: Task;
  projectId: string;
  members: User[];
  onDelete: (task: Task) => void;
  isDragging?: boolean;
}

function TaskCard({ task, projectId, members, onDelete, isDragging }: TaskCardProps) {
  const navigate = useNavigate();
  const assignee = members.find((m) => m.id === task.assignee_id);
  const overdue = isOverdue(task.due_date) && !['resolved', 'qa_tested', 'moved_to_prod', 'closed', 'not_a_bug', 'duplicate'].includes(task.status);
  const isTerminal = ['resolved', 'qa_tested', 'moved_to_prod', 'closed'].includes(task.status);
  const priorityCfg = PRIORITY_CONFIG[task.priority];

  return (
    <div
      className={cn(
        'group relative rounded-xl border border-border bg-card border-l-[3px] p-3.5 transition-all duration-150 cursor-grab active:cursor-grabbing',
        priorityCfg.borderClass,
        isDragging
          ? 'shadow-2xl scale-105 rotate-1 opacity-90 ring-2 ring-primary/30'
          : 'shadow-sm hover:shadow-md hover:-translate-y-0.5',
        isTerminal && 'opacity-70'
      )}
    >
      {/* Delete button */}
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(task); }}
        className="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground/40 opacity-0 transition-all hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100"
        aria-label="Delete task"
      >
        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Title */}
      <p
        className={cn(
          'pr-6 text-sm font-semibold leading-snug cursor-pointer hover:text-primary transition-colors',
          isTerminal ? 'line-through text-muted-foreground' : 'text-card-foreground'
        )}
        onClick={(e) => { e.stopPropagation(); navigate(`/projects/${projectId}/tasks/${task.id}`); }}
      >
        {task.title}
      </p>

      {/* Description */}
      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {task.description}
        </p>
      )}

      {/* Footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <PriorityBadge priority={task.priority} />

        <div className="flex items-center gap-2">
          {task.due_date && (
            <span className={cn(
              'flex items-center gap-1 text-[11px] font-medium rounded-full px-2 py-0.5',
              overdue
                ? 'text-rose-600 bg-rose-50 dark:bg-rose-900/30 dark:text-rose-400'
                : 'text-muted-foreground bg-secondary'
            )}>
              {overdue && (
                <svg className="h-2.5 w-2.5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              )}
              {formatDate(task.due_date)}
            </span>
          )}

          {assignee && (
            <div
              title={assignee.name}
              className="flex h-6 w-6 items-center justify-center rounded-full gradient-primary text-[10px] font-bold text-white shadow-sm ring-2 ring-card"
            >
              {assignee.name[0].toUpperCase()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SortableTaskCard(props: Omit<TaskCardProps, 'isDragging'>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.task.id,
    data: { task: props.task },
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes}
      {...listeners}
    >
      <TaskCard {...props} isDragging={isDragging} />
    </div>
  );
}

interface TaskBoardProps {
  projectId: string;
  tasks: Task[];
  members: User[];
  statusFilter: string;
  assigneeFilter: string;
  onDelete: (task: Task) => void;
}

export function TaskBoard({ projectId, tasks, members, statusFilter, assigneeFilter, onDelete }: TaskBoardProps) {
  const qc = useQueryClient();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) =>
      tasksApi.update(id, { status }),
    onMutate: async ({ id, status }) => {
      await qc.cancelQueries({ queryKey: ['project', projectId] });
      const prev = qc.getQueryData(['project', projectId]);
      qc.setQueryData(['project', projectId], (old: { tasks: Task[] } | undefined) => {
        if (!old) return old;
        return { ...old, tasks: old.tasks.map((t) => (t.id === id ? { ...t, status } : t)) };
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(['project', projectId], ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['project', projectId] }),
  });

  function handleDragStart({ active }: DragStartEvent) {
    setActiveTask(tasks.find((t) => t.id === active.id) ?? null);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    const overCol = ALL_STATUSES.find((s) => s === over.id);
    if (overCol && activeTask && activeTask.status !== overCol) {
      qc.setQueryData(['project', projectId], (old: { tasks: Task[] } | undefined) => {
        if (!old) return old;
        return { ...old, tasks: old.tasks.map((t) => (t.id === active.id ? { ...t, status: overCol } : t)) };
      });
    }
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTask(null);
    if (!over) return;
    const overColStatus = ALL_STATUSES.find((s) => s === over.id);
    const overTask = tasks.find((t) => t.id === over.id);
    const targetStatus: TaskStatus | undefined = overColStatus ?? overTask?.status;
    if (targetStatus && activeTask && activeTask.status !== targetStatus) {
      updateMutation.mutate({ id: active.id as string, status: targetStatus });
    }
  }

  const filtered = tasks.filter((t) => {
    if (statusFilter && t.status !== statusFilter) return false;
    if (assigneeFilter && t.assignee_id !== assigneeFilter) return false;
    return true;
  });

  const byStatus = (s: TaskStatus) => filtered.filter((t) => t.status === s);
  const visibleStatuses: TaskStatus[] = statusFilter
    ? [statusFilter as TaskStatus]
    : ALL_STATUSES;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className={cn(
        statusFilter
          ? 'flex flex-col gap-3 max-w-sm'
          : 'flex flex-row gap-4 overflow-x-auto pb-4 -mx-1 px-1'
      )}>
        {visibleStatuses.map((statusId) => {
          const cfg = STATUS_CONFIG[statusId];
          const colTasks = byStatus(statusId);
          return (
            <div
              key={statusId}
              className={cn(
                'flex flex-col gap-3',
                statusFilter ? 'w-full' : 'min-w-[240px] w-[240px] shrink-0'
              )}
            >
              {/* Column header */}
              <div className={cn(
                'flex items-center justify-between rounded-xl px-3.5 py-2.5 border',
                cfg.colClass
              )}>
                <div className="flex items-center gap-2">
                  <span className={cn('text-base leading-none font-medium', cfg.headerClass)}>{cfg.icon}</span>
                  <span className={cn('text-xs font-bold uppercase tracking-wider truncate', cfg.headerClass)}>
                    {cfg.label}
                  </span>
                </div>
                <span className={cn('rounded-full px-2 py-0.5 text-xs font-bold shrink-0', cfg.countClass)}>
                  {colTasks.length}
                </span>
              </div>

              {/* Drop zone */}
              <SortableContext
                id={statusId}
                items={colTasks.map((t) => t.id)}
                strategy={verticalListSortingStrategy}
              >
                <div
                  className={cn(
                    'flex min-h-[180px] flex-col gap-2.5 rounded-xl p-2 transition-colors duration-150',
                    activeTask ? 'ring-2 ring-inset ring-primary/20 bg-primary/[0.02]' : 'bg-muted/30',
                  )}
                  data-column-id={statusId}
                >
                  {colTasks.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
                      <div className="h-7 w-7 rounded-full border-2 border-dashed border-border flex items-center justify-center">
                        <span className="text-muted-foreground/40">+</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground/60 font-medium text-center px-2">{cfg.emptyText}</p>
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <SortableTaskCard
                        key={task.id}
                        task={task}
                        projectId={projectId}
                        members={members}
                        onDelete={onDelete}
                      />
                    ))
                  )}
                </div>
              </SortableContext>
            </div>
          );
        })}
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
        {activeTask && (
          <TaskCard task={activeTask} projectId={projectId} members={members} onDelete={onDelete} isDragging />
        )}
      </DragOverlay>
    </DndContext>
  );
}
