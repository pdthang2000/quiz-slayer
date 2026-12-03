import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '@quizslayer/domain/identity/errors';

type Mapping = { status: HttpStatus; bug?: boolean };

/** Identity errors (identity.md, ADR-019). The app turns `error` into W5..W9. */
const MAPPINGS: Record<string, Mapping> = {
  NotSignedIn: { status: HttpStatus.UNAUTHORIZED }, // ID-01: show Sign in
  EmailNotInvited: { status: HttpStatus.FORBIDDEN }, // ID-03: W7
  EmailNotVerified: { status: HttpStatus.FORBIDDEN }, // ID-04: "Check your inbox" (W8)
  InvalidEmail: { status: HttpStatus.FORBIDDEN, bug: true },
};

@Catch(DomainError)
export class IdentityErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(IdentityErrorFilter.name);

  catch(error: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const mapping = MAPPINGS[error.code] ?? {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      bug: true,
    };
    if (mapping.bug)
      this.logger.error(`${error.code}: ${error.message}`, error.stack);
    response.status(mapping.status).json({
      error: error.code,
      message: mapping.bug ? 'Something went wrong' : error.message,
    });
  }
}
