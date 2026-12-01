import type { FactoryProvider, InjectionToken } from '@nestjs/common';

/**
 * A Nest provider for a plain use case class (ADR-015): use cases carry no Nest decorators, so
 * they can run on the phone too. `inject` lists the constructor's arguments in order: a token
 * for a port, or the class of another use case.
 *
 *   useCase(AnswerQuiz, [TRANSACTION_RUNNER, DAILY_SESSION_REPOSITORY, OUTBOX, CLOCK])
 */
export function useCase<T, A extends unknown[]>(
  type: new (...args: A) => T,
  inject: InjectionToken[],
): FactoryProvider<T> {
  // Catches a missing or extra dependency when the module is built, not at the first request.
  if (inject.length !== type.length)
    throw new Error(
      `useCase(${type.name}): ${inject.length} dependencies given, the constructor takes ${type.length}`,
    );
  return {
    provide: type,
    useFactory: (...deps: unknown[]) => new type(...(deps as A)),
    inject,
  };
}
