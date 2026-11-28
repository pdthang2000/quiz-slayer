import { runEngineChecks } from './engine-checks';

// The same checks must pass on Node (where the domain is tested today) and on the phone.
describe('engine checks (Phase O0)', () => {
  it.each(runEngineChecks().map((r) => [r.id, r] as const))('%s passes on Node', (_id, result) => {
    expect(result.detail).toBeDefined();
    expect(result.ok).toBe(true);
  });
});
