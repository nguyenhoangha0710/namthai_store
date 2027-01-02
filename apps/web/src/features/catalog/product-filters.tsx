import { type FormEvent, useState } from 'react';
import type { Taxonomy } from '../../shared/api/schema';
import { formatNumber, parseVnd } from '../../shared/format.ts';
import { Button } from '../../shared/ui/button.tsx';
import { TextField } from '../../shared/ui/field.tsx';
import { childrenOf, rootOf } from './product-view.ts';
import type { ProductFilter } from './queries.ts';

type Filters = Pick<ProductFilter, 'categoryId' | 'sportId' | 'maxPrice'>;
type ProductFiltersProps = {
  readonly taxonomy: Taxonomy;
  readonly value: Filters;
  /** On a wide screen each choice applies at once. On a phone they wait for the button. */
  readonly instant: boolean;
  readonly onApply: (filters: Filters) => void;
  readonly onClear?: () => void;
};

export function ProductFilters({
  taxonomy,
  value,
  instant,
  onApply,
  onClear,
}: ProductFiltersProps) {
  const [draft, setDraft] = useState(value);
  const [price, setPrice] = useState(
    value.maxPrice === undefined ? '' : formatNumber(value.maxPrice),
  );
  const shown = instant ? value : draft;

  const choose = (change: Filters) => {
    const next = { ...shown, ...change };
    if (instant) onApply(next);
    else setDraft(next);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onApply({ ...shown, maxPrice: parseVnd(price) });
  };

  const { categories, sports } = taxonomy;
  const root = shown.categoryId === undefined ? undefined : rootOf(categories, shown.categoryId);
  const options = childrenOf(categories, root?.categoryId ?? null);
  const all = root ? `Tất cả ${root.name.toLowerCase()}` : 'Tất cả sản phẩm';

  return (
    <form className="filters" onSubmit={submit}>
      <fieldset>
        <legend>Danh mục</legend>
        {[{ categoryId: root?.categoryId, name: all }, ...options].map(({ categoryId, name }) => (
          <label key={name} className="radio">
            <input
              type="radio"
              name="categoryId"
              checked={shown.categoryId === categoryId}
              onChange={() => choose({ categoryId })}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Môn</legend>
        {sports.map(({ sportId, name }) => (
          <label key={sportId} className="radio">
            <input
              type="radio"
              name="sportId"
              checked={shown.sportId === sportId}
              onChange={() => choose({ sportId })}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <TextField
        label="Giá tối đa"
        inputMode="numeric"
        placeholder="1.000.000 ₫"
        value={price}
        onChange={(event) => setPrice(event.target.value)}
      />
      <Button type="submit" look={instant ? 'line' : 'main'} wide>
        Áp dụng
      </Button>
      {onClear && (
        <Button look="line" wide onClick={onClear}>
          Bỏ lọc
        </Button>
      )}
    </form>
  );
}
