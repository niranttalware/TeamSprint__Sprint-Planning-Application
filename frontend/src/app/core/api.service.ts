import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  FormError, MyReport, ProgressInput, Role, Sprint, SprintInput, SprintListItem, Task, TaskInput, TeamMember, TeamReport, User,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  // Team
  team = () => firstValueFrom(this.http.get<TeamMember[]>('/api/team'));
  addMember = (body: { name: string; email: string; role: Role; password: string; managerId: string }) =>
    firstValueFrom(this.http.post<User>('/api/team', body));
  updateMember = (id: string, body: { name?: string; active?: boolean }) =>
    firstValueFrom(this.http.patch<User>(`/api/team/${id}`, body));
  resetPassword = (id: string, password: string) =>
    firstValueFrom(this.http.post<User>(`/api/team/${id}/reset-password`, { password }));
  moveDeveloper = (id: string, managerId: string) =>
    firstValueFrom(this.http.post<User>(`/api/team/${id}/move`, { managerId }));
  handOver = (id: string, managerId: string) =>
    firstValueFrom(this.http.post<{ sprints: number; developers: number }>(`/api/team/${id}/hand-over`, { managerId }));

  // Sprints
  sprints = () => firstValueFrom(this.http.get<SprintListItem[]>('/api/sprints'));
  sprint = (id: string) => firstValueFrom(this.http.get<Sprint>(`/api/sprints/${id}`));
  createSprint = (body: SprintInput) => firstValueFrom(this.http.post<Sprint>('/api/sprints', body));
  updateSprint = (id: string, body: SprintInput) => firstValueFrom(this.http.put<Sprint>(`/api/sprints/${id}`, body));
  deleteSprint = (id: string) => firstValueFrom(this.http.delete<null>(`/api/sprints/${id}`));

  // Tasks. Developers receive only their own.
  tasks = (sprintId?: string) =>
    firstValueFrom(this.http.get<Task[]>('/api/tasks', { params: sprintId ? { sprint: sprintId } : {} }));
  createTask = (sprintId: string, body: TaskInput) =>
    firstValueFrom(this.http.post<Task>('/api/tasks', { ...body, sprintId }));
  updateTask = (id: string, body: TaskInput) => firstValueFrom(this.http.put<Task>(`/api/tasks/${id}`, body));
  updateProgress = (id: string, body: ProgressInput) =>
    firstValueFrom(this.http.patch<Task>(`/api/tasks/${id}/progress`, body));
  deleteTask = (id: string) => firstValueFrom(this.http.delete<null>(`/api/tasks/${id}`));

  // Reports
  teamReport = (filter: { sprint?: string; manager?: string }) =>
    firstValueFrom(this.http.get<TeamReport>('/api/reports/team', { params: filter }));
  myReport = () => firstValueFrom(this.http.get<MyReport>('/api/reports/me'));
}

/** Turns anything thrown by an API call into a message that can be shown on screen. */
export function toFormError(err: unknown): FormError {
  if (err instanceof HttpErrorResponse && err.error && typeof err.error.message === 'string') {
    return { message: err.error.message, field: err.error.field };
  }
  return { message: 'Could not reach the server. Check that the backend is running, then try again.' };
}
