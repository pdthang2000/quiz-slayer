import { useCase } from './use-case.provider';

class Greet {
  constructor(
    private readonly name: string,
    private readonly punctuation: string,
  ) {}
  execute() {
    return `hi ${this.name}${this.punctuation}`;
  }
}

describe('useCase', () => {
  it('builds the class from its dependencies, in order', () => {
    const provider = useCase(Greet, ['NAME', 'PUNCTUATION']);
    expect(provider.provide).toBe(Greet);
    expect(provider.inject).toEqual(['NAME', 'PUNCTUATION']);
    const built = provider.useFactory('Jackkie', '!') as Greet;
    expect(built.execute()).toBe('hi Jackkie!');
  });

  it('refuses a wrong number of dependencies', () => {
    expect(() => useCase(Greet, ['NAME'])).toThrow(
      'useCase(Greet): 1 dependencies given, the constructor takes 2',
    );
  });
});
