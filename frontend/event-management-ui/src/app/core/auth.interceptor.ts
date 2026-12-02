import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.token();
  return next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request)
    .pipe(catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401 &&
          !request.url.endsWith('/auth/login') && !request.url.endsWith('/auth/register')) {
        auth.logout();
      }
      return throwError(() => error);
    }));
};
