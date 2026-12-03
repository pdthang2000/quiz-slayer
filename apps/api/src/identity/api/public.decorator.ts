import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** A route that needs no sign-in (e.g. the health check). Everything else does (ID-01). */
export const Public = () => SetMetadata(IS_PUBLIC, true);
