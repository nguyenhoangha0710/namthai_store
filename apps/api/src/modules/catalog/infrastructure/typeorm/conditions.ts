// Collects WHERE parts and their parameters, so no input ever becomes SQL text.
export class Conditions {
  readonly values: unknown[] = [];
  private readonly parts: string[] = [];

  get sql(): string {
    return this.parts.length === 0 ? '' : `WHERE ${this.parts.join(' AND ')}`;
  }

  add(part: string): void {
    this.parts.push(part);
  }

  value(value: unknown, type: 'bigint' | 'text' = 'bigint'): string {
    this.values.push(value);
    return `$${this.values.length}::${type}`;
  }

  // position() treats % and _ as ordinary characters, unlike LIKE.
  addContains(column: 'p.name_key' | 'c.code', part: string | undefined): void {
    if (part !== undefined) this.add(`position(${this.value(part, 'text')} IN ${column}) > 0`);
  }
}
