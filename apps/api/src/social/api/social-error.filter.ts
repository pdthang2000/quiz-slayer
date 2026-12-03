import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';
import { DomainError } from '@quizslayer/domain/social/errors';

type Mapping = { status: HttpStatus; bug?: boolean };

/** Social errors (social.md, ADR-021). The app turns `error` (+ `reason`) into W13, W14. */
const MAPPINGS: Record<string, Mapping> = {
  InvalidUsername: { status: HttpStatus.BAD_REQUEST },
  UsernameTaken: { status: HttpStatus.CONFLICT },
  ProfileExists: { status: HttpStatus.CONFLICT },
  ProfileChanged: { status: HttpStatus.CONFLICT },
  ProfileNotFound: { status: HttpStatus.NOT_FOUND },
};

@Catch(DomainError)
export class SocialErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(SocialErrorFilter.name);

  catch(error: DomainError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const mapping = MAPPINGS[error.code] ?? {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      bug: true,
    };
    if (mapping.bug)
      this.logger.error(`${error.code}: ${error.message}`, error.stack);
    const reason = (error as unknown as { reason?: string }).reason;
    response.status(mapping.status).json({
      error: error.code,
      message: mapping.bug ? 'Something went wrong' : error.message,
      ...(reason ? { reason } : {}),
    });
  }
}
