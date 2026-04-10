import {
  useState,
  useRef,
  useEffect,
  type FormEvent,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
  forwardRef,
} from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi, tasksApi, commentsApi, activitiesApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { FullPageSpinner } from '@/components/ui/spinner';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { cn, formatDate, formatRelativeTime, isOverdue } from '@/lib/utils';
import { STATUS_CONFIG, PRIORITY_CONFIG, DONE_STATUSES, ALL_STATUSES } from '@/lib/taskConfig';
import { users as mockUsers } from '@/mocks/data';
import type { Comment, ActivityEntry, User } from '@/types';

// ── Inline editable title ─────────────────────────────────────────────────────
function InlineTitle({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setDraft(value); }, [value]);
  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);

  function commit() {
    const trimmed = draft.trim();
    if (trimmed && trimmed !== value) onSave(trimmed);
    else setDraft(value);
    setEditing(false);
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') commit();
    if (e.key === 'Escape') { setDraft(value); setEditing(false); }
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        className="w-full rounded-lg border-2 border-primary bg-transparent text-2xl font-black tracking-tight text-foreground outline-none px-1 py-0.5"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={handleKey}
      />
    );
  }

  return (
    <h1
      className="cursor-text text-2xl font-black tracking-tight text-foreground hover:bg-secondary/50 rounded-lg px-1 py-0.5 transition-colors group relative"
      onClick={() => setEditing(true)}
      title="Click to edit title"
    >
      {value}
      <svg className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
      </svg>
    </h1>
  );
}

// ── Auto-growing textarea ─────────────────────────────────────────────────────
const AutoTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>((props, ref) => {
  const innerRef = useRef<HTMLTextAreaElement>(null);
  const resolvedRef = (ref as React.RefObject<HTMLTextAreaElement>) ?? innerRef;

  function grow() {
    const el = resolvedRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  return <textarea ref={resolvedRef} rows={1} onInput={grow} {...props} />;
});
AutoTextarea.displayName = 'AutoTextarea';

// ── Inline editable description ───────────────────────────────────────────────
function InlineDescription({ value, onSave }: { value: string | null; onSave: (v: string | null) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? '');
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { setDraft(value ?? ''); }, [value]);
  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      ref.current.style.height = 'auto';
      ref.current.style.height = `${ref.current.scrollHeight}px`;
    }
  }, [editing]);

  function commit() {
    const trimmed = draft.trim();
    onSave(trimmed || null);
    setEditing(false);
  }

  function handleKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Escape') { setDraft(value ?? ''); setEditing(false); }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit();
  }

  if (editing) {
    return (
      <div className="rounded-xl border-2 border-primary bg-card">
        <AutoTextarea
          ref={ref}
          className="w-full resize-none bg-transparent p-3 text-sm text-foreground outline-none leading-relaxed"
          placeholder="Add a description…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKey}
        />
        <div className="flex justify-end gap-2 border-t border-border px-3 py-2">
          <button
            onClick={() => { setDraft(value ?? ''); setEditing(false); }}
            className="rounded-lg px-3 py-1 text-xs font-semibold text-muted-foreground hover:bg-secondary"
          >
            Cancel
          </button>
          <button onClick={commit} className="rounded-lg px-3 py-1 text-xs font-bold gradient-primary text-white">
            Save
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="group relative cursor-text rounded-xl border border-transparent hover:border-border hover:bg-secondary/30 p-3 transition-all min-h-[60px]"
      onClick={() => setEditing(true)}
    >
      {value ? (
        <p className="whitespace-pre-wrap text-sm text-foreground leading-relaxed">{value}</p>
      ) : (
        <p className="text-sm text-muted-foreground/60 italic">Add a description…</p>
      )}
      <svg className="absolute right-3 top-3 h-4 w-4 text-muted-foreground/40 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
      </svg>
    </div>
  );
}

// ── Sidebar property row ──────────────────────────────────────────────────────
function PropertyRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-border last:border-0">
      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-muted-foreground">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{label}</p>
        {children}
      </div>
    </div>
  );
}

// ── Activity feed (comments + activity entries) ───────────────────────────────
type TimelineItem =
  | { kind: 'comment'; item: Comment; ts: number }
  | { kind: 'activity'; item: ActivityEntry; ts: number };

function ActivityFeed({
  taskId,
  currentUser,
  members,
}: {
  taskId: string;
  currentUser: User | null;
  members: User[];
}) {
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const [focused, setFocused] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { data: commentsData, isLoading: commentsLoading } = useQuery({
    queryKey: ['comments', taskId],
    queryFn: () => commentsApi.list(taskId),
  });

  const { data: activitiesData, isLoading: activitiesLoading } = useQuery({
    queryKey: ['activities', taskId],
    queryFn: () => activitiesApi.list(taskId),
  });

  const addMutation = useMutation({
    mutationFn: (text: string) => commentsApi.create(taskId, text),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', taskId] });
      setBody('');
      setFocused(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => commentsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['comments', taskId] }),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    addMutation.mutate(body.trim());
  }

  const isLoading = commentsLoading || activitiesLoading;

  const timeline: TimelineItem[] = [
    ...(commentsData?.comments ?? []).map((c): TimelineItem => ({
      kind: 'comment',
      item: c,
      ts: new Date(c.created_at).getTime(),
    })),
    ...(activitiesData?.activities ?? []).map((a): TimelineItem => ({
      kind: 'activity',
      item: a,
      ts: new Date(a.created_at).getTime(),
    })),
  ].sort((a, b) => a.ts - b.ts);

  const commentCount = commentsData?.comments.length ?? 0;

  return (
    <div className="mt-8">
      <div className="mb-4 flex items-center gap-2">
        <svg className="h-4 w-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
        </svg>
        <h3 className="text-sm font-bold text-foreground">Activity</h3>
        {timeline.length > 0 && (
          <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-bold text-muted-foreground">
            {timeline.length}
          </span>
        )}
        {commentCount > 0 && (
          <span className="text-xs text-muted-foreground">· {commentCount} comment{commentCount !== 1 ? 's' : ''}</span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="flex gap-3 animate-pulse">
              <div className="h-8 w-8 rounded-full bg-secondary shrink-0" />
              <div className="flex-1 space-y-2 pt-1">
                <div className="h-3 w-24 rounded bg-secondary" />
                <div className="h-3 w-full rounded bg-secondary" />
              </div>
            </div>
          ))}
        </div>
      ) : timeline.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-8 text-center">
          <svg className="h-8 w-8 text-muted-foreground/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
          <p className="text-xs text-muted-foreground">No activity yet. Be the first to comment.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {timeline.map((entry) =>
            entry.kind === 'comment' ? (
              <CommentItem
                key={entry.item.id}
                comment={entry.item as Comment}
                author={members.find((m) => m.id === (entry.item as Comment).user_id)}
                isOwn={(entry.item as Comment).user_id === currentUser?.id}
                onDelete={() => deleteMutation.mutate(entry.item.id)}
                deleting={deleteMutation.isPending}
              />
            ) : (
              <ActivityItem
                key={entry.item.id}
                activity={entry.item as ActivityEntry}
                actor={members.find((m) => m.id === (entry.item as ActivityEntry).user_id)}
              />
            )
          )}
        </div>
      )}

      {/* Add comment */}
      {currentUser && (
        <form onSubmit={handleSubmit} className="mt-5">
          <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full gradient-primary text-xs font-bold text-white">
              {currentUser.name[0].toUpperCase()}
            </div>
            <div className={cn(
              'flex-1 rounded-xl border bg-card transition-all overflow-hidden',
              focused ? 'border-primary shadow-sm' : 'border-border'
            )}>
              <AutoTextarea
                ref={textareaRef}
                className="w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
                placeholder="Write a comment…"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onFocus={() => setFocused(true)}
              />
              {(focused || body) && (
                <div className="flex justify-end gap-2 px-3 pb-2.5">
                  <button
                    type="button"
                    onClick={() => { setBody(''); setFocused(false); }}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-secondary transition-colors"
                  >
                    Cancel
                  </button>
                  <Button type="submit" size="sm" loading={addMutation.isPending} disabled={!body.trim()}>
                    Comment
                  </Button>
                </div>
              )}
            </div>
          </div>
        </form>
      )}
    </div>
  );
}

function CommentItem({
  comment,
  author,
  isOwn,
  onDelete,
  deleting,
}: {
  comment: Comment;
  author?: User;
  isOwn: boolean;
  onDelete: () => void;
  deleting: boolean;
}) {
  const name = author?.name ?? 'Unknown';
  return (
    <div className="group flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full gradient-primary text-xs font-bold text-white">
        {name[0].toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="text-sm font-bold text-foreground">{name}</span>
          <span className="text-xs text-muted-foreground">{formatRelativeTime(comment.created_at)}</span>
          {isOwn && (
            <button
              onClick={onDelete}
              disabled={deleting}
              className="ml-auto hidden text-xs text-muted-foreground/50 hover:text-destructive transition-colors group-hover:block"
            >
              Delete
            </button>
          )}
        </div>
        <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/90 leading-relaxed">
          {comment.body}
        </p>
      </div>
    </div>
  );
}

function ActivityItem({ activity, actor }: { activity: ActivityEntry; actor?: User }) {
  const actorName = actor?.name ?? 'Someone';

  const typeLabel: Record<ActivityEntry['type'], string> = {
    status_change: 'changed status',
    priority_change: 'changed priority',
    assignee_change: 'changed assignee',
  };

  return (
    <div className="flex gap-3 items-start">
      {/* Small system icon */}
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary border border-border text-muted-foreground mt-0.5">
        {activity.type === 'status_change' && (
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        )}
        {activity.type === 'priority_change' && (
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 4.5h14.25M3 9h9.75M3 13.5h5.25m5.25-.75L17.25 9m0 0L21 12.75M17.25 9v12" />
          </svg>
        )}
        {activity.type === 'assignee_change' && (
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0" />
          </svg>
        )}
      </div>
      <div className="flex-1 min-w-0 py-1">
        <p className="text-xs text-muted-foreground leading-relaxed">
          <span className="font-semibold text-foreground">{actorName}</span>
          {' '}{typeLabel[activity.type]}:{' '}
          <span className="font-medium text-foreground/70 line-through decoration-muted-foreground/50">
            {activity.from_label}
          </span>
          <span className="mx-1.5 text-muted-foreground/50">→</span>
          <span className="font-semibold text-foreground">{activity.to_label}</span>
          <span className="ml-2 text-muted-foreground/60">· {formatRelativeTime(activity.created_at)}</span>
        </p>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export function TaskDetailPage() {
  const { projectId, taskId } = useParams<{ projectId: string; taskId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const { data: project, isLoading, isError } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => projectsApi.get(projectId!),
    enabled: !!projectId,
  });

  const task = project?.tasks.find((t) => t.id === taskId);

  const updateMutation = useMutation({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    mutationFn: (body: any) => tasksApi.update(taskId!, body),
    onSuccess: (updated) => {
      qc.setQueryData(['project', projectId], (old: typeof project | undefined) => {
        if (!old) return old;
        return { ...old, tasks: old.tasks.map((t) => (t.id === taskId ? updated : t)) };
      });
      // Invalidate activities so the new activity entry appears
      qc.invalidateQueries({ queryKey: ['activities', taskId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => tasksApi.delete(taskId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['project', projectId] });
      navigate(`/projects/${projectId}`);
    },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function patch(body: Record<string, any>) {
    updateMutation.mutate(body);
  }

  if (isLoading) return <FullPageSpinner />;
  if (isError || !project) return <Alert variant="error" className="m-6">Project not found.</Alert>;
  if (!task) return <Alert variant="error" className="m-6">Task not found.</Alert>;

  // Build member list from all users in mock data
  const members: User[] = [...mockUsers];

  const assignee = members.find((m) => m.id === task.assignee_id);
  const statusCfg = STATUS_CONFIG[task.status];
  const priorityCfg = PRIORITY_CONFIG[task.priority];
  const overdueTask = isOverdue(task.due_date) && !DONE_STATUSES.includes(task.status);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between py-4 border-b border-border mb-0">
        <nav className="flex items-center gap-1.5 text-sm">
          <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">Projects</Link>
          <ChevronIcon />
          <Link to={`/projects/${projectId}`} className="text-muted-foreground hover:text-foreground transition-colors max-w-[150px] truncate">
            {project.name}
          </Link>
          <ChevronIcon />
          <span className="text-foreground font-semibold max-w-[200px] truncate">{task.title}</span>
        </nav>
        <button
          onClick={() => navigate(`/projects/${projectId}`)}
          className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground rounded-lg border border-border px-3 h-8 hover:bg-secondary transition-colors"
        >
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
          Back to board
        </button>
      </div>

      {/* Two-column layout */}
      <div className="flex flex-col-reverse gap-6 pt-6 lg:flex-row lg:gap-8">

        {/* Main content */}
        <div className="flex-1 min-w-0">

          {/* Status + Priority chips */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {statusCfg && (
              <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold', statusCfg.bg)}>
                <span className={cn('h-1.5 w-1.5 rounded-full', statusCfg.dot)} />
                {statusCfg.label}
              </span>
            )}
            {priorityCfg && (
              <span className={cn('inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold', priorityCfg.color)}>
                <span className="font-black">{priorityCfg.icon}</span>
                {priorityCfg.label} priority
              </span>
            )}
            {overdueTask && (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-600 dark:bg-rose-900/30 dark:text-rose-400">
                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                Overdue
              </span>
            )}
          </div>

          {/* Title */}
          <InlineTitle value={task.title} onSave={(v) => patch({ title: v })} />

          {/* Description */}
          <div className="mt-6">
            <div className="mb-2 flex items-center gap-2">
              <svg className="h-4 w-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25H12" />
              </svg>
              <h3 className="text-sm font-bold text-foreground">Description</h3>
            </div>
            <InlineDescription
              value={task.description}
              onSave={(v) => patch({ description: v ?? undefined })}
            />
          </div>

          {/* Activity feed */}
          <ActivityFeed
            taskId={taskId!}
            currentUser={currentUser as User | null}
            members={members}
          />
        </div>

        {/* Right sidebar */}
        <aside className="w-full lg:w-72 shrink-0">
          <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
            <div className="border-b border-border px-4 py-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Properties</h3>
            </div>

            <div className="px-4 divide-y divide-border">

              {/* Status */}
              <PropertyRow
                label="Status"
                icon={<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
              >
                <div className="flex flex-col gap-0.5 max-h-64 overflow-y-auto pr-0.5 scrollbar-thin">
                  {ALL_STATUSES.map((statusId) => {
                    const cfg = STATUS_CONFIG[statusId];
                    const isSelected = task.status === statusId;
                    return (
                      <button
                        key={statusId}
                        onClick={() => patch({ status: statusId })}
                        className={cn(
                          'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all text-left',
                          isSelected
                            ? cfg.bg + ' ring-1 ring-inset ring-current/20'
                            : 'text-muted-foreground hover:bg-secondary'
                        )}
                      >
                        <span className={cn('h-2 w-2 rounded-full shrink-0', cfg.dot)} />
                        <span className="truncate">{cfg.label}</span>
                        {isSelected && (
                          <svg className="ml-auto h-3.5 w-3.5 text-current shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              </PropertyRow>

              {/* Priority */}
              <PropertyRow
                label="Priority"
                icon={<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3 4.5h14.25M3 9h9.75M3 13.5h9.75m4.5-4.5v12m0 0l-3.75-3.75M17.25 21L21 17.25" /></svg>}
              >
                <div className="flex flex-col gap-1">
                  {(['high', 'medium', 'low'] as const).map((p) => {
                    const cfg = PRIORITY_CONFIG[p];
                    return (
                      <button
                        key={p}
                        onClick={() => patch({ priority: p })}
                        className={cn(
                          'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all text-left',
                          task.priority === p
                            ? 'bg-secondary ring-2 ring-primary/20'
                            : 'text-muted-foreground hover:bg-secondary'
                        )}
                      >
                        <span className={cn('font-black text-sm leading-none', cfg.color)}>{cfg.icon}</span>
                        <span className={task.priority === p ? cfg.color : ''}>{cfg.label}</span>
                        {task.priority === p && (
                          <svg className="ml-auto h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                        )}
                      </button>
                    );
                  })}
                </div>
              </PropertyRow>

              {/* Assignee */}
              <PropertyRow
                label="Assignee"
                icon={<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>}
              >
                <div className="flex flex-col gap-1">
                  <button
                    onClick={() => patch({ assignee_id: null })}
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all text-left',
                      !task.assignee_id ? 'bg-secondary ring-2 ring-primary/20 text-foreground' : 'text-muted-foreground hover:bg-secondary'
                    )}
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-dashed border-muted-foreground/40 text-muted-foreground/40 text-[10px]">–</span>
                    Unassigned
                    {!task.assignee_id && (
                      <svg className="ml-auto h-3.5 w-3.5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    )}
                  </button>
                  {members.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => patch({ assignee_id: m.id })}
                      className={cn(
                        'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all text-left',
                        task.assignee_id === m.id ? 'bg-secondary ring-2 ring-primary/20 text-foreground' : 'text-muted-foreground hover:bg-secondary'
                      )}
                    >
                      <span className="flex h-5 w-5 items-center justify-center rounded-full gradient-primary text-[9px] font-bold text-white shrink-0">
                        {m.name[0].toUpperCase()}
                      </span>
                      <span className="truncate">{m.name}</span>
                      {task.assignee_id === m.id && (
                        <svg className="ml-auto h-3.5 w-3.5 text-primary shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              </PropertyRow>

              {/* Due date */}
              <PropertyRow
                label="Due date"
                icon={<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>}
              >
                <input
                  type="date"
                  className={cn(
                    'h-8 w-full rounded-lg border border-input bg-background px-2 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring',
                    overdueTask && 'border-rose-400 text-rose-600 dark:text-rose-400'
                  )}
                  value={task.due_date ?? ''}
                  onChange={(e) => patch({ due_date: e.target.value || null })}
                />
                {task.due_date && (
                  <button
                    onClick={() => patch({ due_date: null })}
                    className="mt-1 text-[11px] text-muted-foreground/60 hover:text-destructive transition-colors"
                  >
                    Clear date
                  </button>
                )}
              </PropertyRow>
            </div>

            {/* Meta footer */}
            <div className="border-t border-border bg-muted/30 px-4 py-3 space-y-1.5">
              <MetaRow label="Created" value={formatDate(task.created_at)} />
              <MetaRow label="Updated" value={formatDate(task.updated_at)} />
              {assignee && <MetaRow label="Assigned to" value={assignee.name} />}
            </div>

            {/* Delete task */}
            <div className="border-t border-border px-4 py-3">
              <button
                onClick={() => {
                  if (confirm(`Delete "${task.title}"? This cannot be undone.`)) {
                    deleteMutation.mutate();
                  }
                }}
                disabled={deleteMutation.isPending}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
              >
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
                {deleteMutation.isPending ? 'Deleting…' : 'Delete this task'}
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ChevronIcon() {
  return (
    <svg className="h-3.5 w-3.5 text-muted-foreground/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
    </svg>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-[11px] font-medium text-foreground">{value}</span>
    </div>
  );
}
