import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (request: HttpRequest<unknown>, next: HttpHandlerFn) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const token = auth.accessToken();
  const authenticatedRequest = token
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` }, withCredentials: true })
    : request.clone({ withCredentials: true });

  return next(authenticatedRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !request.url.includes('/auth/login') && !request.url.includes('/auth/refresh')) {
        return auth.refresh().pipe(
          switchMap(() => {
            const refreshedToken = auth.accessToken();
            const retryRequest = refreshedToken
              ? request.clone({ setHeaders: { Authorization: `Bearer ${refreshedToken}` }, withCredentials: true })
              : request.clone({ withCredentials: true });
            return next(retryRequest);
          }),
          catchError((refreshError) => {
            auth.redirectToSessionExpired();
            return throwError(() => refreshError);
          }),
        );
      }

      if (error.status === 403) {
        void router.navigateByUrl('/auth/unauthorized');
      }

      return throwError(() => error);
    }),
  );
};
