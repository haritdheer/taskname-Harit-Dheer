import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi, tasksApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Alert } from '@/components/ui/alert';
import { FullPageSpinner } from '@/components/ui/spinner';
import { TaskModal } from '@/components/tasks/TaskModal';
import { TaskBoard } from '@/components/tasks/TaskBoard';
import { ProjectForm } from '@/components/projects/ProjectForm';
import { formatDate } from '@/lib/utils';
import { STATUS_CONFIG, ALL_STATUSES, DONE_STATUSES } from '@/lib/taskConfig';
import type { Task, User, ApiError } from '@/types';
import { users as mockUsers } from '@/mocks/data';
import { cn } from '@/lib/utils';

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'All' },
  ...ALL_STATUSES.map((s) => ({ value: s, label: STATUS_CONFIG[s].label })),
];

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [taskDeleteError, setTaskDeleteError] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsApi.get(id!),
    enabled: !!id,
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => tasksApi.delete(taskId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['project', id] }); setDeleteTask(null); },
    onError: (err) => setTaskDeleteError((err as unknown as ApiError).error),
  });

  if (isLoading) return <FullPageSpinner />;
  if (isError || !data) return <Alert variant="error" className="m-6">Project not found.</Alert>;

  const project = data;
  const tasks = data.tasks ?? [];
  const isOwner = currentUser?.id === project.owner_id;

  const projectMemberIds = new Set(tasks.map((t) => t.assignee_id).filter(Boolean));
  const projectMembers: User[] = mockUsers.filter((u) => projectMemberIds.has(u.id));
  if (currentUser && !projectMembers.find((m) => m.id === currentUser.id)) {
    projectMembers.push(currentUser as User);
  }

  const openCnt = tasks.filter((t) => t.status === 'open').length;
  const inProgCnt = tasks.filter((t) => t.status === 'in_progress').length;
  const doneCnt = tasks.filter((t) => DONE_STATUSES.includes(t.status)).length;
  const donePercent = tasks.length ? Math.round((doneCnt / tasks.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 pt-6 pb-4 text-sm">
        <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
          Projects
        </Link>
        <svg className="h-3.5 w-3.5 text-muted-foreground/50" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
        <span className="font-semibold text-foreground truncate max-w-[200px]">{project.name}</span>
      </div>

      {/* Project header card */}
      <div className="mb-6 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-black text-foreground tracking-tight truncate">{project.name}</h1>
              {isOwner && (
                <button
                  onClick={() => setEditProjectOpen(true)}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                  aria-label="Edit project"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round"
                      d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125" />
                  </svg>
                </button>
              )}
            </div>
            {project.description && (
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">{project.description}</p>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Created {formatDate(project.created_at)}
            </p>
          </div>
          <Button onClick={() => setTaskModalOpen(true)} size="lg" className="shrink-0">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            Add task
          </Button>
        </div>

        {/* Stats row */}
        {tasks.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-border pt-4">
            <div className="flex items-center gap-4">
              <Stat label="Total" value={tasks.length} color="text-foreground" />
              <Stat label="Open" value={openCnt} color="text-blue-600 dark:text-blue-400" />
              <Stat label="In Progress" value={inProgCnt} color="text-violet-600 dark:text-violet-400" />
              <Stat label="Done" value={doneCnt} color="text-emerald-600 dark:text-emerald-400" />
            </div>
            {/* Progress bar */}
            <div className="flex flex-1 min-w-[140px] items-center gap-2">
              <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-500"
                  style={{ width: `${donePercent}%` }}
                />
              </div>
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums w-8 text-right">
                {donePercent}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Filter bar */}
      <div className="mb-5 flex flex-wrap items-start gap-2">
        {/* Status pill filters — horizontally scrollable */}
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1 overflow-x-auto max-w-full flex-shrink-0">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 whitespace-nowrap shrink-0',
                statusFilter === f.value
                  ? 'gradient-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Assignee filter */}
        {projectMembers.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-xl border border-border bg-card p-1">
            <button
              onClick={() => setAssigneeFilter('')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150',
                !assigneeFilter
                  ? 'gradient-primary text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
              )}
            >
              Anyone
            </button>
            {projectMembers.map((m) => (
              <button
                key={m.id}
                onClick={() => setAssigneeFilter(assigneeFilter === m.id ? '' : m.id)}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150',
                  assigneeFilter === m.id
                    ? 'gradient-primary text-white shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}
              >
                <span className={cn(
                  'flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold',
                  assigneeFilter === m.id ? 'bg-white/20 text-white' : 'bg-primary/20 text-primary'
                )}>
                  {m.name[0]}
                </span>
                {m.name.split(' ')[0]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Board */}
      <TaskBoard
        projectId={id!}
        tasks={tasks}
        members={projectMembers}
        statusFilter={statusFilter}
        assigneeFilter={assigneeFilter}
        onDelete={(task) => { setTaskDeleteError(''); setDeleteTask(task); }}
      />

      {/* Modals */}
      {/* Create task modal (edit now happens on the task detail page) */}
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        projectId={id!}
        task={null}
        members={projectMembers}
      />
      <Modal open={editProjectOpen} onClose={() => setEditProjectOpen(false)} title="Edit project">
        <ProjectForm project={project} onSuccess={() => setEditProjectOpen(false)} onCancel={() => setEditProjectOpen(false)} />
      </Modal>
      <Modal open={!!deleteTask} onClose={() => setDeleteTask(null)} title="Delete task">
        <div className="space-y-5">
          {taskDeleteError && <Alert variant="error">{taskDeleteError}</Alert>}
          <div className="rounded-xl bg-destructive/8 border border-destructive/20 p-4">
            <p className="text-sm text-foreground leading-relaxed">
              Delete <strong>{deleteTask?.title}</strong>? This cannot be undone.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTask(null)}>Cancel</Button>
            <Button variant="destructive" loading={deleteTaskMutation.isPending}
              onClick={() => deleteTask && deleteTaskMutation.mutate(deleteTask.id)}>
              Delete task
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <p className={cn('text-xl font-black tabular-nums', color)}>{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}
