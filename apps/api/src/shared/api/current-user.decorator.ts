import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/**
 * Q-09, ID-02: the demo user that owns today's data. In demo mode (AUTH_MODE, the default)
 * every request is this user; in firebase mode Jackkie's account was linked to this id once
 * (slice 8e, a row in `app_user`).
 */
export const DEMO_USER_ID =
  process.env.DEMO_USER_ID ?? '00000000-0000-4000-8000-000000000001';

/** Our user id for this request, set by Identity's AuthGuard (ADR-019). */
export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): string => {
    const userId = context
      .switchToHttp()
      .getRequest<{ userId?: string }>().userId;
    if (!userId) throw new Error('CurrentUser on a route without AuthGuard');
    return userId;
  },
);
