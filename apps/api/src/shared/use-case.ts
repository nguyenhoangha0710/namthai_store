type Dependencies<Arguments extends unknown[]> = {
  [Index in keyof Arguments]: new (...args: never[]) => Arguments[Index];
};

// Use cases stay free of NestJS, so modules list their dependencies in constructor order.
// The compiler checks that each dependency fits the constructor parameter in the same place.
export function useCase<Arguments extends unknown[], Instance>(
  type: new (...args: Arguments) => Instance,
  inject: [...Dependencies<Arguments>],
) {
  return { provide: type, inject, useFactory: (...args: Arguments) => new type(...args) };
}
