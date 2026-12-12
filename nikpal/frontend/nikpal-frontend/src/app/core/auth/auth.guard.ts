import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.setupStatus().pipe(
    switchMap((response) => {
      if (response.data?.setupRequired) {
        return of(router.createUrlTree(['/auth/initial-setup']));
      }

      if (!auth.isAuthenticated()) {
        return of(router.createUrlTree(['/auth/login']));
      }

      if (auth.currentUser()) {
        return of(true);
      }

      return auth.me().pipe(
        map(() => true),
        catchError(() => of(router.createUrlTree(['/auth/login']))),
      );
    }),
    catchError(() => of(router.createUrlTree(['/auth/login']))),
  );
};

export const loginAvailabilityGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.setupStatus().pipe(
    map((response) => response.data?.setupRequired ? router.createUrlTree(['/auth/initial-setup']) : true),
    catchError(() => of(true)),
  );
};

export const setupGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  return auth.setupStatus().pipe(
    map((response) => response.data?.setupRequired ? true : router.createUrlTree(['/auth/login'])),
    catchError(() => of(router.createUrlTree(['/auth/login']))),
  );
};

export const authenticatedOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return true;
  }

  return router.createUrlTree(['/auth/login']);
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return true;
  const user = auth.currentUser();
  return router.createUrlTree(user?.merchantId ? ['/merchant/dashboard'] : ['/admin/dashboard']);
};

export const adminOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) return router.createUrlTree(['/auth/login']);
  return auth.currentUser()?.merchantId ? router.createUrlTree(['/merchant/dashboard']) : true;
};

export const merchantOnlyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) return router.createUrlTree(['/merchant/login']);
  return auth.currentUser()?.merchantId ? true : router.createUrlTree(['/admin/dashboard']);
};

export const roleGuard: CanActivateFn = () => true;
export const permissionGuard: CanActivateFn = () => true;
export const sessionGuard: CanActivateFn = () => true;
