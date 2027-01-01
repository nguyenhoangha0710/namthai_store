import { Injectable, type PipeTransform } from '@nestjs/common';
import { badRequest, invalidInput } from '../../../http/api-error';
import { InvalidFieldError } from '../../../modules/catalog/domain/text';

export type Fields = Readonly<Record<string, unknown>>;

// A number beyond the safe range cannot be an id that exists, so it ends as not found.
@Injectable()
export class IdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = /^\d+$/.test(value) ? Number(value) : 0;
    if (id < 1) throw badRequest();
    return Math.min(id, Number.MAX_SAFE_INTEGER);
  }
}

export function readBody(body: unknown, allowed: readonly string[]): Fields {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) throw badRequest();
  if (Object.keys(body).some((key) => !allowed.includes(key))) throw badRequest();
  return body as Fields;
}

// Every field is optional in a change, but a change must name at least one.
export function readChanges(body: unknown, allowed: readonly string[]): Fields {
  const fields = readBody(body, allowed);
  if (Object.keys(fields).length === 0) throw invalidInput('body');
  return fields;
}

export function readText(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new InvalidFieldError(field);
  return value;
}

export function readNullableText(value: unknown, field: string): string | null {
  return value === null ? null : readText(value, field);
}

export function readNumber(value: unknown, field: string): number {
  if (typeof value !== 'number') throw new InvalidFieldError(field);
  return value;
}

export function readId(value: unknown, field: string): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) throw new InvalidFieldError(field);
  return value as number;
}

export function readList(value: unknown, field: string): readonly unknown[] {
  if (!Array.isArray(value)) throw new InvalidFieldError(field);
  return value;
}

export function readChoice<Choice extends string>(
  value: unknown,
  choices: readonly Choice[],
  field: string,
): Choice {
  const choice = choices.find((candidate) => candidate === value);
  if (choice === undefined) throw new InvalidFieldError(field);
  return choice;
}

// Applies read only to a field that was sent. Null counts as sent.
export function ifSent<T, Key extends string>(
  fields: Fields,
  key: Key,
  read: (value: unknown) => T,
): { readonly [Name in Key]?: T } {
  const sent = Object.hasOwn(fields, key) ? { [key]: read(fields[key]) } : {};
  return sent as { readonly [Name in Key]?: T };
}
