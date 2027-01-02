import { Link, useSearchParams } from 'react-router';

type StatusTabsProps<T extends string> = {
  readonly label: string;
  /** The first tab is the default, so it needs no ?status= in the address. */
  readonly tabs: readonly { readonly value: T | undefined; readonly label: string }[];
  readonly value: T | undefined;
};

export function StatusTabs<T extends string>({ label, tabs, value }: StatusTabsProps<T>) {
  const [params] = useSearchParams();
  return (
    <nav className="tabs" aria-label={label}>
      {tabs.map((tab, index) => {
        const next = new URLSearchParams(params);
        next.delete('page');
        if (index === 0 || tab.value === undefined) next.delete('status');
        else next.set('status', tab.value);
        const on = tab.value === value;
        return (
          <Link
            key={tab.label}
            to={{ search: next.toString() }}
            className={on ? 'chip chip-on' : 'chip'}
            aria-current={on ? 'true' : undefined}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Reads ?status= and accepts only the values the page knows. */
export const readStatus = <T extends string>(
  params: URLSearchParams,
  known: readonly T[],
): T | undefined => known.find((status) => status === params.get('status'));
