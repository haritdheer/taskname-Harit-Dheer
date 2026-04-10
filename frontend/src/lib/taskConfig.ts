import type { TaskStatus, TaskPriority } from '@/types';

export interface StatusConfig {
  label: string;
  dot: string;
  bg: string;
  badgeClass: string;
  colClass: string;
  headerClass: string;
  countClass: string;
  emptyText: string;
  icon: string;
}

export const STATUS_CONFIG: Record<TaskStatus, StatusConfig> = {
  open: {
    label: 'Open',
    icon: '○',
    dot: 'bg-blue-500',
    bg: 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800',
    colClass: 'bg-blue-50/80 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800/50',
    headerClass: 'text-blue-700 dark:text-blue-400',
    countClass: 'bg-blue-100 text-blue-700 dark:bg-blue-800/50 dark:text-blue-300',
    emptyText: 'Nothing here yet',
  },
  in_progress: {
    label: 'In Progress',
    icon: '◑',
    dot: 'bg-violet-500',
    bg: 'bg-violet-50 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-400 dark:border-violet-800',
    colClass: 'bg-violet-50/80 border-violet-200 dark:bg-violet-900/20 dark:border-violet-800/50',
    headerClass: 'text-violet-700 dark:text-violet-400',
    countClass: 'bg-violet-100 text-violet-700 dark:bg-violet-800/50 dark:text-violet-300',
    emptyText: 'Drag tasks here',
  },
  in_review: {
    label: 'In Review',
    icon: '◎',
    dot: 'bg-cyan-500',
    bg: 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-900/30 dark:text-cyan-400 dark:border-cyan-800',
    colClass: 'bg-cyan-50/80 border-cyan-200 dark:bg-cyan-900/20 dark:border-cyan-800/50',
    headerClass: 'text-cyan-700 dark:text-cyan-400',
    countClass: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-800/50 dark:text-cyan-300',
    emptyText: 'Pull requests under review',
  },
  in_qa: {
    label: 'In QA',
    icon: '◈',
    dot: 'bg-amber-500',
    bg: 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
    colClass: 'bg-amber-50/80 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800/50',
    headerClass: 'text-amber-700 dark:text-amber-400',
    countClass: 'bg-amber-100 text-amber-700 dark:bg-amber-800/50 dark:text-amber-300',
    emptyText: 'Nothing awaiting QA',
  },
  qa_tested: {
    label: 'QA Tested',
    icon: '✓',
    dot: 'bg-teal-500',
    bg: 'bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400 dark:border-teal-800',
    colClass: 'bg-teal-50/80 border-teal-200 dark:bg-teal-900/20 dark:border-teal-800/50',
    headerClass: 'text-teal-700 dark:text-teal-400',
    countClass: 'bg-teal-100 text-teal-700 dark:bg-teal-800/50 dark:text-teal-300',
    emptyText: 'No tested items',
  },
  resolved: {
    label: 'Resolved',
    icon: '●',
    dot: 'bg-emerald-500',
    bg: 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
    colClass: 'bg-emerald-50/80 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800/50',
    headerClass: 'text-emerald-700 dark:text-emerald-400',
    countClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-800/50 dark:text-emerald-300',
    emptyText: 'Complete tasks to see them here',
  },
  reopen: {
    label: 'Reopen',
    icon: '↺',
    dot: 'bg-orange-500',
    bg: 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300',
    badgeClass: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800',
    colClass: 'bg-orange-50/80 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800/50',
    headerClass: 'text-orange-700 dark:text-orange-400',
    countClass: 'bg-orange-100 text-orange-700 dark:bg-orange-800/50 dark:text-orange-300',
    emptyText: 'No reopened issues',
  },
  not_a_bug: {
    label: 'Not a Bug',
    icon: '✕',
    dot: 'bg-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800',
    colClass: 'bg-rose-50/80 border-rose-200 dark:bg-rose-900/20 dark:border-rose-800/50',
    headerClass: 'text-rose-600 dark:text-rose-400',
    countClass: 'bg-rose-100 text-rose-700 dark:bg-rose-800/50 dark:text-rose-300',
    emptyText: 'No invalid reports',
  },
  deferred: {
    label: 'Deferred',
    icon: '⏸',
    dot: 'bg-slate-400',
    bg: 'bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400',
    badgeClass: 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700',
    colClass: 'bg-slate-50/80 border-slate-200 dark:bg-slate-800/30 dark:border-slate-700/50',
    headerClass: 'text-slate-500 dark:text-slate-400',
    countClass: 'bg-slate-200 text-slate-600 dark:bg-slate-700/50 dark:text-slate-300',
    emptyText: 'Nothing deferred',
  },
  duplicate: {
    label: 'Duplicate',
    icon: '⊘',
    dot: 'bg-pink-400',
    bg: 'bg-pink-50 dark:bg-pink-900/30 text-pink-700 dark:text-pink-300',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-900/30 dark:text-pink-400 dark:border-pink-800',
    colClass: 'bg-pink-50/80 border-pink-200 dark:bg-pink-900/20 dark:border-pink-800/50',
    headerClass: 'text-pink-600 dark:text-pink-400',
    countClass: 'bg-pink-100 text-pink-700 dark:bg-pink-800/50 dark:text-pink-300',
    emptyText: 'No duplicates found',
  },
  moved_to_prod: {
    label: 'Moved to Prod',
    icon: '⬆',
    dot: 'bg-indigo-500',
    bg: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400 dark:border-indigo-800',
    colClass: 'bg-indigo-50/80 border-indigo-200 dark:bg-indigo-900/20 dark:border-indigo-800/50',
    headerClass: 'text-indigo-700 dark:text-indigo-400',
    countClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-800/50 dark:text-indigo-300',
    emptyText: 'Nothing shipped yet',
  },
  closed: {
    label: 'Closed',
    icon: '⊗',
    dot: 'bg-gray-400',
    bg: 'bg-gray-50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400',
    badgeClass: 'bg-gray-50 text-gray-600 border-gray-200 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-700',
    colClass: 'bg-gray-50/80 border-gray-200 dark:bg-gray-800/30 dark:border-gray-700/50',
    headerClass: 'text-gray-500 dark:text-gray-400',
    countClass: 'bg-gray-200 text-gray-600 dark:bg-gray-700/50 dark:text-gray-300',
    emptyText: 'No closed items',
  },
};

export const ALL_STATUSES = Object.keys(STATUS_CONFIG) as TaskStatus[];

/** Statuses considered "done" for progress bar calculation */
export const DONE_STATUSES: TaskStatus[] = [
  'resolved', 'qa_tested', 'moved_to_prod', 'closed', 'not_a_bug', 'duplicate',
];

export interface PriorityConfig {
  label: string;
  icon: string;
  color: string;
  badgeClass: string;
  borderClass: string;
}

export const PRIORITY_CONFIG: Record<TaskPriority, PriorityConfig> = {
  high: {
    label: 'High',
    icon: '↑',
    color: 'text-rose-600 dark:text-rose-400',
    badgeClass: 'bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400 dark:border-rose-800',
    borderClass: 'border-l-rose-500',
  },
  medium: {
    label: 'Medium',
    icon: '→',
    color: 'text-amber-600 dark:text-amber-400',
    badgeClass: 'bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
    borderClass: 'border-l-amber-400',
  },
  low: {
    label: 'Low',
    icon: '↓',
    color: 'text-slate-500 dark:text-slate-400',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-700',
    borderClass: 'border-l-slate-300 dark:border-l-slate-600',
  },
};
