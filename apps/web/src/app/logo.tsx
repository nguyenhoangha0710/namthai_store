import { Link } from 'react-router';

type LogoProps = { readonly to?: string; readonly note?: string };

export function Logo({ to = '/', note }: LogoProps) {
  return (
    <Link to={to} className="logo">
      <img src="/images/logo.png" alt="" width={36} height={36} />
      <span>
        NT STORE
        {note && <small>{note}</small>}
      </span>
    </Link>
  );
}
