import { Routes } from '@angular/router';
import { guestOnly, loggedIn, onlyFor, sendHome } from './core/guards';
import { APP_NAME } from './core/brand';
import { Shell } from './layout/shell';

const title = (page: string) => `${page} · ${APP_NAME}`;

export const routes: Routes = [
  { path: 'login', title: title('Log in'), canActivate: [guestOnly], loadComponent: () => import('./pages/login').then((m) => m.Login) },
  { path: 'setup', title: title('Set up'), canActivate: [guestOnly], loadComponent: () => import('./pages/setup').then((m) => m.Setup) },
  { path: 'password', title: title('Change password'), canActivate: [loggedIn], loadComponent: () => import('./pages/change-password').then((m) => m.ChangePassword) },
  {
    path: '',
    component: Shell,
    canActivate: [loggedIn],
    children: [
      { path: '', pathMatch: 'full', canActivate: [sendHome], children: [] },
      {
        path: '',
        canActivateChild: [onlyFor('admin', 'manager')],
        children: [
          { path: 'dashboard', title: title('Dashboard'), loadComponent: () => import('./pages/dashboard').then((m) => m.Dashboard) },
          { path: 'sprints', title: title('Sprints'), loadComponent: () => import('./pages/sprints').then((m) => m.Sprints) },
          { path: 'sprints/:id', title: title('Sprint'), loadComponent: () => import('./pages/sprint-detail').then((m) => m.SprintDetail) },
          { path: 'team', title: title('Team'), loadComponent: () => import('./pages/team').then((m) => m.Team) },
        ],
      },
      {
        path: '',
        canActivateChild: [onlyFor('developer')],
        children: [
          { path: 'my-tasks', title: title('My tasks'), loadComponent: () => import('./pages/my-tasks').then((m) => m.MyTasks) },
          { path: 'my-results', title: title('My results'), loadComponent: () => import('./pages/my-results').then((m) => m.MyResults) },
        ],
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
