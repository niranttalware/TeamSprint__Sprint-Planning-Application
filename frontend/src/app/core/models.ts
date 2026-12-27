export type Role = 'admin' | 'manager' | 'developer';
export type Status = 'To Do' | 'In Progress' | 'Done';
export type TimingState = 'on-track' | 'overdue' | 'on-time' | 'late';

export const ROLE_NAMES: Record<Role, string> = { admin: 'Admin', manager: 'Manager', developer: 'Developer' };
export const STATUSES: Status[] = ['To Do', 'In Progress', 'Done'];

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
}

export interface TeamMember extends User {
  /** The lead of a developer's team. */
  manager: { id: string; name: string } | null;
  openTasks: number;
}

export interface Session {
  token: string;
  user: User;
}

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  manager: { id: string; name: string };
  startDate: string;
  endDate: string;
  phase: 'upcoming' | 'active' | 'finished';
  totalDays: number;
  daysUsed: number;
}

export interface SprintListItem extends Sprint {
  tasks: number;
  done: number;
}

/** `managerId` counts only when the admin creates a sprint. */
export type SprintInput = Pick<Sprint, 'name' | 'goal' | 'startDate' | 'endDate'> & { managerId?: string };

export interface Timing {
  state: TimingState;
  daysLate: number;
}

export interface Task {
  id: string;
  taskNo: number;
  title: string;
  description: string;
  status: Status;
  plannedHours: number;
  actualHours: number | null;
  startDate: string;
  plannedEndDate: string;
  completedOn: string | null;
  timing: Timing;
  sprint: { id: string; name: string; endDate: string };
  assignee: { id: string; name: string; active: boolean };
}

export interface ProgressInput {
  status: Status;
  actualHours: number | null;
}

export interface TaskInput extends ProgressInput {
  title: string;
  description: string;
  assigneeId: string;
  plannedHours: number | null;
  startDate: string;
  completedOn: string | null;
}

export interface Summary {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  onTime: number;
  late: number;
  overdue: number;
  plannedHours: number;
  actualHours: number;
  differencePercent: number | null;
  openPlannedHours: number;
}

export interface NamedSummary extends Summary {
  id: string;
  name: string;
}

export interface TeamReport {
  totals: Summary;
  developers: NamedSummary[];
  overdueTasks: Task[];
}

export interface MyReport {
  totals: Summary;
  sprints: NamedSummary[];
}

/** An error ready to show to the user. `field` names the input it belongs to, if any. */
export interface FormError {
  message: string;
  field?: string;
}
