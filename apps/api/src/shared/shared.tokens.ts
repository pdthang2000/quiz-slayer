/**
 * Nest DI tokens for the shared application ports. The ports live in
 * @quizslayer/application/shared (ADR-015); only Nest needs tokens, so they stay in the API.
 */
export const CLOCK = Symbol('Clock');
export const EVENT_PUBLISHER = Symbol('EventPublisher');
export const ID_GENERATOR = Symbol('IdGenerator');
export const OUTBOX = Symbol('Outbox');
export const OUTBOX_HANDLERS = Symbol('OutboxHandlers');
export const TRANSACTION_RUNNER = Symbol('TransactionRunner');
