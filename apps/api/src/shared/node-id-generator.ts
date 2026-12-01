import { randomUUID } from 'node:crypto';
import type { IdGenerator } from '@quizslayer/application/shared/id-generator';

/** The API's IdGenerator (ADR-015): UUID v4 from node:crypto. */
export const nodeIdGenerator: IdGenerator = { newId: () => randomUUID() };
