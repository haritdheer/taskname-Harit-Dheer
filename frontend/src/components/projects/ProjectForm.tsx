import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';
import type { ApiError, Project } from '@/types';

interface ProjectFormProps {
  project?: Project;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ProjectForm({ project, onSuccess, onCancel }: ProjectFormProps) {
  const qc = useQueryClient();
  const isEdit = !!project;

  const [name, setName] = useState(project?.name ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState('');

  const mutation = useMutation({
    mutationFn: isEdit
      ? () => projectsApi.update(project!.id, { name, description: description || undefined })
      : () => projectsApi.create({ name, description: description || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      if (isEdit) qc.invalidateQueries({ queryKey: ['project', project!.id] });
      onSuccess();
    },
    onError: (err) => {
      const e = err as unknown as ApiError;
      if (e.fields) setErrors(e.fields);
      else setApiError(e.error);
    },
  });

  function handleSubmit(evt: FormEvent) {
    evt.preventDefault();
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    mutation.mutate();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {apiError && <Alert variant="error">{apiError}</Alert>}
      <Input
        id="proj-name"
        label="Project name"
        placeholder="e.g. Website Redesign"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name}
        autoFocus
      />
      <Textarea
        id="proj-desc"
        label="Description (optional)"
        placeholder="What's this project about?"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={mutation.isPending}>
          {isEdit ? 'Save changes' : 'Create project'}
        </Button>
      </div>
    </form>
  );
}
