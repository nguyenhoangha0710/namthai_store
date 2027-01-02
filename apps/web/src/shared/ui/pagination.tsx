import { Link, useSearchParams } from 'react-router';

type PaginationProps = { readonly page: number; readonly limit: number; readonly total: number };

/** Page links that keep every other filter in the address. */
export function Pagination({ page, limit, total }: PaginationProps) {
  const [params] = useSearchParams();
  const last = Math.max(1, Math.ceil(total / limit));
  if (last === 1) return null;

  const to = (target: number) => {
    const next = new URLSearchParams(params);
    if (target === 1) next.delete('page');
    else next.set('page', String(target));
    return { search: next.toString() };
  };

  return (
    <nav className="pagination" aria-label="Trang">
      {page > 1 && <Link to={to(page - 1)}>Trước</Link>}
      {pagesAround(page, last).map((number) => (
        <Link key={number} to={to(number)} aria-current={number === page ? 'page' : undefined}>
          {number}
        </Link>
      ))}
      {page < last && <Link to={to(page + 1)}>Sau</Link>}
    </nav>
  );
}

function pagesAround(page: number, last: number): number[] {
  const first = Math.max(1, Math.min(page - 2, last - 4));
  return Array.from({ length: Math.min(5, last) }, (_, index) => first + index);
}

/** Reads ?page=, and falls back to 1 for anything that is not a whole positive number. */
export function readPage(params: URLSearchParams): number {
  return readId(params, 'page') ?? 1;
}

export function readId(params: URLSearchParams, name: string): number | undefined {
  const value = Number(params.get(name) ?? Number.NaN);
  return Number.isSafeInteger(value) && value >= 1 ? value : undefined;
}
