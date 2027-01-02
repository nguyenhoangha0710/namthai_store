/** Outlines drawn on a 24 by 24 grid. They take the color and size of the text around them. */
const SHAPES = {
  admin: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  back: 'm15 5-7 7 7 7',
  box: 'm12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9',
  cart: 'M2.5 4H5l2.4 10.5h10.4L20.5 7H5.7M9 19.5h.01M16.5 19.5h.01',
  cartAdd: 'M2.5 4H5l2.4 10.5h10.4l.9-3M9 19.5h.01M16.5 19.5h.01M15.5 3.5v6M12.5 6.5h6',
  chart: 'M4 4v16h16M8.5 16v-4M13 16V8M17.5 16v-6',
  chat: 'M4 5h16v11h-8.5L7 20v-4H4zM8 9h8M8 12h5',
  close: 'm6 6 12 12M18 6 6 18',
  down: 'M12 5v14M6 13l6 6 6-6',
  facebook: 'M15.5 4H14a3.5 3.5 0 0 0-3.5 3.5V20M7.5 12h7',
  filter: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.700l1-1',
  menu: 'M4 7h16M4 12h16M4 17h16',
  next: 'm9 5 7 7-7 7',
  phone: 'M7 3h10v18H7zM11 18h2',
  picture: 'M4 5h16v14H4zM4 16l4.5-4.5 4 4 2.5-2.5 5 5M15.5 9h.01',
  pin: 'M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11zM12 12.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 8h5M9.5 12h5',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20',
  shop: 'M4 10v10h16V10M3 9l2-5h14l2 5zM10 20v-6h4v6',
  signOut: 'M10 4H5v16h5M9.5 12H20M16 8l4 4-4 4',
  tiktok: 'M13 4v11.500a3.5 3.5 0 1 1-3.5-3.500M13 4c.3 2.6 2 4.3 4.8 4.5',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  up: 'M12 19V5M6 11l6-6 6 6',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.500c.7-4 3.6-6 7.5-6s6.8 2 7.5 6',
} as const;

export type IconName = keyof typeof SHAPES;

/** Decoration only. Whatever holds the icon says what it does. */
export function Icon({ name }: { readonly name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={SHAPES[name]} />
    </svg>
  );
}
