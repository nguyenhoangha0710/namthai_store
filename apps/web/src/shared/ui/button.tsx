import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

type Look = { readonly look?: 'main' | 'line' | 'danger'; readonly wide?: boolean };

const classOf = ({ look = 'main', wide }: Look): string =>
  `button button-${look}${wide ? ' button-wide' : ''}`;

export function Button({
  look,
  wide,
  type = 'button',
  ...rest
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...rest} type={type} className={classOf({ look, wide })} />;
}

export function ButtonLink({ look, wide, ...rest }: Look & LinkProps) {
  return <Link {...rest} className={classOf({ look, wide })} />;
}
