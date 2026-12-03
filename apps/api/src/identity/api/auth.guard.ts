import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { SignIn } from '@quizslayer/application/identity/sign-in';
import { DEMO_USER_ID } from '../../shared/api/current-user.decorator';
import { AUTH_MODE, type AuthMode } from '../identity.tokens';
import { IS_PUBLIC } from './public.decorator';

export type SignedInRequest = Request & { userId?: string };

/**
 * Who is calling, for every route except @Public() ones (ADR-019).
 * demo mode: the demo user, as before Phase 8. firebase mode: `Authorization: Bearer <token>`
 * → SignIn (ID-01..ID-04); its errors go to IdentityErrorFilter (401 / 403).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_MODE) private readonly mode: AuthMode,
    private readonly signIn: SignIn,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (
      this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
        context.getHandler(),
        context.getClass(),
      ])
    )
      return true;
    const request = context.switchToHttp().getRequest<SignedInRequest>();
    if (this.mode === 'demo') {
      request.userId = DEMO_USER_ID;
      return true;
    }
    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ')
      ? header.slice('Bearer '.length).trim()
      : undefined;
    request.userId = await this.signIn.execute({ token });
    return true;
  }
}
