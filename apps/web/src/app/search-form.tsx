import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toQuery } from '../shared/api/http.ts';
import { Icon } from '../shared/ui/icon.tsx';

/** Searches the whole shop by name. The result lives in the address, so it can be shared. */
export function SearchForm() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = params.get('q') ?? '';

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const q = String(new FormData(event.currentTarget).get('q')).trim();
    void navigate(`/san-pham${toQuery({ q })}`);
  };

  return (
    <form className="search" role="search" onSubmit={submit}>
      <input
        key={current}
        type="search"
        name="q"
        defaultValue={current}
        maxLength={200}
        placeholder="Tìm sản phẩm"
        aria-label="Tìm theo tên sản phẩm"
      />
      <button type="submit" aria-label="Tìm" title="Tìm">
        <Icon name="search" />
      </button>
    </form>
  );
}
