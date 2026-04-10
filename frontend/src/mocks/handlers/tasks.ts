import { http, HttpResponse } from 'msw';
import { projects, tasks, comments, activities, users, uuid, now } from '../data';
import { getAuthenticatedUser, unauthorized } from './auth';
import { STATUS_CONFIG, PRIORITY_CONFIG } from '@/lib/taskConfig';
import type { Task, Comment, ActivityEntry, TaskStatus, TaskPriority } from '@/types';

const BASE = 'http://localhost:4000';

export const taskHandlers = [
  // GET /projects/:id/tasks
  http.get(`${BASE}/projects/:id/tasks`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const project = projects.find((p) => p.id === params.id);
    if (!project) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const url = new URL(request.url);
    const statusFilter = url.searchParams.get('status');
    const assigneeFilter = url.searchParams.get('assignee');

    let result = tasks.filter((t) => t.project_id === params.id);
    if (statusFilter) result = result.filter((t) => t.status === statusFilter);
    if (assigneeFilter) result = result.filter((t) => t.assignee_id === assigneeFilter);

    return HttpResponse.json({ tasks: result });
  }),

  // POST /projects/:id/tasks
  http.post(`${BASE}/projects/:id/tasks`, async ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const project = projects.find((p) => p.id === params.id);
    if (!project) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const body = (await request.json()) as {
      title?: string;
      description?: string;
      priority?: string;
      assignee_id?: string | null;
      due_date?: string | null;
    };

    if (!body.title) {
      return HttpResponse.json(
        { error: 'validation failed', fields: { title: 'is required' } },
        { status: 400 }
      );
    }

    const task: Task = {
      id: uuid(),
      title: body.title,
      description: body.description ?? null,
      status: 'open',
      priority: (body.priority as Task['priority']) ?? 'medium',
      project_id: params.id as string,
      assignee_id: body.assignee_id ?? null,
      due_date: body.due_date ?? null,
      created_at: now(),
      updated_at: now(),
    };
    tasks.push(task);
    return HttpResponse.json(task, { status: 201 });
  }),

  // PATCH /tasks/:id
  http.patch(`${BASE}/tasks/:id`, async ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const idx = tasks.findIndex((t) => t.id === params.id);
    if (idx === -1) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const oldTask = { ...tasks[idx] };
    const body = (await request.json()) as Partial<Task>;

    // Auto-log activity entries for tracked fields
    const timestamp = now();

    if (body.status && body.status !== oldTask.status) {
      const fromLabel = STATUS_CONFIG[oldTask.status as TaskStatus]?.label ?? oldTask.status;
      const toLabel = STATUS_CONFIG[body.status as TaskStatus]?.label ?? body.status;
      const entry: ActivityEntry = {
        id: uuid(),
        task_id: oldTask.id,
        user_id: user.id,
        type: 'status_change',
        from_label: fromLabel,
        to_label: toLabel,
        created_at: timestamp,
      };
      activities.push(entry);
    }

    if (body.priority && body.priority !== oldTask.priority) {
      const fromLabel = PRIORITY_CONFIG[oldTask.priority as TaskPriority]?.label ?? oldTask.priority;
      const toLabel = PRIORITY_CONFIG[body.priority as TaskPriority]?.label ?? body.priority;
      const entry: ActivityEntry = {
        id: uuid(),
        task_id: oldTask.id,
        user_id: user.id,
        type: 'priority_change',
        from_label: fromLabel,
        to_label: toLabel,
        created_at: timestamp,
      };
      activities.push(entry);
    }

    if ('assignee_id' in body && body.assignee_id !== oldTask.assignee_id) {
      const fromUser = oldTask.assignee_id ? users.find((u) => u.id === oldTask.assignee_id) : null;
      const toUser = body.assignee_id ? users.find((u) => u.id === body.assignee_id) : null;
      const fromLabel = fromUser ? fromUser.name : 'Unassigned';
      const toLabel = toUser ? toUser.name : 'Unassigned';
      const entry: ActivityEntry = {
        id: uuid(),
        task_id: oldTask.id,
        user_id: user.id,
        type: 'assignee_change',
        from_label: fromLabel,
        to_label: toLabel,
        created_at: timestamp,
      };
      activities.push(entry);
    }

    tasks[idx] = { ...tasks[idx], ...body, updated_at: timestamp };
    return HttpResponse.json(tasks[idx]);
  }),

  // DELETE /tasks/:id
  http.delete(`${BASE}/tasks/:id`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const idx = tasks.findIndex((t) => t.id === params.id);
    if (idx === -1) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const task = tasks[idx];
    const project = projects.find((p) => p.id === task.project_id);
    if (project && project.owner_id !== user.id && task.assignee_id !== user.id) {
      return HttpResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    const taskId = tasks[idx].id;
    tasks.splice(idx, 1);

    // Also delete this task's comments and activities
    const commentIdxs = comments
      .map((c, i) => (c.task_id === taskId ? i : -1))
      .filter((i) => i !== -1)
      .reverse();
    commentIdxs.forEach((i) => comments.splice(i, 1));

    const activityIdxs = activities
      .map((a, i) => (a.task_id === taskId ? i : -1))
      .filter((i) => i !== -1)
      .reverse();
    activityIdxs.forEach((i) => activities.splice(i, 1));

    return new HttpResponse(null, { status: 204 });
  }),

  // ── Comments ───────────────────────────────────────────────────────────────

  // GET /tasks/:id/comments
  http.get(`${BASE}/tasks/:id/comments`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const task = tasks.find((t) => t.id === params.id);
    if (!task) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const result = comments
      .filter((c) => c.task_id === params.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    return HttpResponse.json({ comments: result });
  }),

  // POST /tasks/:id/comments
  http.post(`${BASE}/tasks/:id/comments`, async ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const task = tasks.find((t) => t.id === params.id);
    if (!task) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const body = (await request.json()) as { body?: string };
    if (!body.body?.trim()) {
      return HttpResponse.json(
        { error: 'validation failed', fields: { body: 'is required' } },
        { status: 400 }
      );
    }

    const comment: Comment = {
      id: uuid(),
      task_id: params.id as string,
      user_id: user.id,
      body: body.body.trim(),
      created_at: now(),
    };
    comments.push(comment);
    return HttpResponse.json(comment, { status: 201 });
  }),

  // DELETE /comments/:id
  http.delete(`${BASE}/comments/:id`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const idx = comments.findIndex((c) => c.id === params.id);
    if (idx === -1) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    if (comments[idx].user_id !== user.id) {
      return HttpResponse.json({ error: 'forbidden' }, { status: 403 });
    }

    comments.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),

  // ── Activities ─────────────────────────────────────────────────────────────

  // GET /tasks/:id/activity
  http.get(`${BASE}/tasks/:id/activity`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const task = tasks.find((t) => t.id === params.id);
    if (!task) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const result = activities
      .filter((a) => a.task_id === params.id)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    return HttpResponse.json({ activities: result });
  }),
];
