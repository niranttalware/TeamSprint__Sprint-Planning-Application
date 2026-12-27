import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';

// Guards only choose which page to show. The backend checks every request itself.

export const loggedIn: CanActivateFn = (_route, state) => {
  const user = inject(AuthService).user();
  const router = inject(Router);
  if (!user) return router.parseUrl('/login');
  if (user.mustChangePassword && state.url !== '/password') return router.parseUrl('/password');
  return true;
};

export const guestOnly: CanActivateFn = () =>
  inject(AuthService).user() ? inject(Router).parseUrl('/') : true;

export const sendHome: CanActivateFn = () => inject(Router).parseUrl(inject(AuthService).homePath());

export const onlyFor = (...roles: Role[]): CanActivateFn => () => {
  const user = inject(AuthService).user();
  return (!!user && roles.includes(user.role)) || inject(Router).parseUrl('/');
};
