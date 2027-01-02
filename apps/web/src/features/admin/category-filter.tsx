import { useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Category } from '../../shared/api/schema';
import { childrenOf } from '../catalog/product-view.ts';

type CategoryFilterProps = {
  readonly categories: readonly Category[];
  readonly categoryId: number | undefined;
};

/** Choosing a group shows everything below it too. */
export function CategoryFilter({ categories, categoryId }: CategoryFilterProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [params] = useSearchParams();
  const current = categories.find((category) => category.categoryId === categoryId);

  const linkTo = (id: number | undefined, label: string) => {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (id === undefined) next.delete('categoryId');
    else next.set('categoryId', String(id));
    return (
      <Link
        to={{ search: next.toString() }}
        aria-current={id === categoryId ? 'true' : undefined}
        onClick={() => ref.current?.removeAttribute('open')}
      >
        {label}
      </Link>
    );
  };

  return (
    <details
      ref={ref}
      className="category-filter"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          event.currentTarget.removeAttribute('open');
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        event.currentTarget.removeAttribute('open');
        event.currentTarget.querySelector('summary')?.focus();
      }}
    >
      <summary>Danh mục: {current?.name ?? 'Tất cả'}</summary>
      <div className="category-panel">
        {linkTo(undefined, 'Tất cả danh mục')}
        <div className="category-groups">
          {childrenOf(categories, null).map((group) => (
            <ul key={group.categoryId}>
              <li>{linkTo(group.categoryId, group.name)}</li>
              {childrenOf(categories, group.categoryId).map((child) => (
                <li key={child.categoryId}>{linkTo(child.categoryId, child.name)}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </details>
  );
}
