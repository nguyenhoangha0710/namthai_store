import { useEffect, useState } from 'react';

/** Whether the page has moved down by more than this share of the screen. */
export function useScrolled(share: number): boolean {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > window.innerHeight * share);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [share]);
  return scrolled;
}
