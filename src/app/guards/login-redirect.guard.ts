import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Si ya hay sesión, no mostrar login/registro. */
export const loginRedirectGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.waitUntilReady();
  if (!auth.user()) {
    return true;
  }
  return router.createUrlTree(['/']);
};
