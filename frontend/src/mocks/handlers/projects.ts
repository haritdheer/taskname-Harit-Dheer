import { http, HttpResponse } from 'msw';
import { projects, tasks, uuid, now } from '../data';
import { getAuthenticatedUser, unauthorized } from './auth';
import type { Project } from '@/types';

const BASE = 'http://localhost:4000';

export const projectHandlers = [
  // GET /projects
  http.get(`${BASE}/projects`, ({ request }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    // Projects where user is owner OR has a task assigned
    const taskProjectIds = new Set(
      tasks.filter((t) => t.assignee_id === user.id).map((t) => t.project_id)
    );
    const visible = projects.filter(
      (p) => p.owner_id === user.id || taskProjectIds.has(p.id)
    );
    return HttpResponse.json({ projects: visible });
  }),

  // POST /projects
  http.post(`${BASE}/projects`, async ({ request }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const body = (await request.json()) as { name?: string; description?: string };
    if (!body.name) {
      return HttpResponse.json(
        { error: 'validation failed', fields: { name: 'is required' } },
        { status: 400 }
      );
    }
    const project: Project = {
      id: uuid(),
      name: body.name,
      description: body.description ?? null,
      owner_id: user.id,
      created_at: now(),
    };
    projects.push(project);
    return HttpResponse.json(project, { status: 201 });
  }),

  // GET /projects/:id
  http.get(`${BASE}/projects/:id`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const project = projects.find((p) => p.id === params.id);
    if (!project) return HttpResponse.json({ error: 'not found' }, { status: 404 });

    const projectTasks = tasks.filter((t) => t.project_id === project.id);
    return HttpResponse.json({ ...project, tasks: projectTasks });
  }),

  // PATCH /projects/:id
  http.patch(`${BASE}/projects/:id`, async ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const idx = projects.findIndex((p) => p.id === params.id);
    if (idx === -1) return HttpResponse.json({ error: 'not found' }, { status: 404 });
    if (projects[idx].owner_id !== user.id) {
      return HttpResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    const body = (await request.json()) as { name?: string; description?: string };
    projects[idx] = { ...projects[idx], ...body };
    return HttpResponse.json(projects[idx]);
  }),

  // DELETE /projects/:id
  http.delete(`${BASE}/projects/:id`, ({ request, params }) => {
    const user = getAuthenticatedUser(request);
    if (!user) return unauthorized();

    const idx = projects.findIndex((p) => p.id === params.id);
    if (idx === -1) return HttpResponse.json({ error: 'not found' }, { status: 404 });
    if (projects[idx].owner_id !== user.id) {
      return HttpResponse.json({ error: 'forbidden' }, { status: 403 });
    }
    // Remove project and all its tasks
    const projectId = projects[idx].id;
    projects.splice(idx, 1);
    const taskIdxs = tasks
      .map((t, i) => (t.project_id === projectId ? i : -1))
      .filter((i) => i !== -1)
      .reverse();
    taskIdxs.forEach((i) => tasks.splice(i, 1));
    return new HttpResponse(null, { status: 204 });
  }),
];
