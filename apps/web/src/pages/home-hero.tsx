import { useEffect, useRef } from 'react';

const ENTER_MS = 900;
const HOLD_MS = 3000;
const LEAVE_MS = 600;
const TOTAL_MS = ENTER_MS + HOLD_MS + LEAVE_MS;
const ENTERED = ENTER_MS / TOTAL_MS;
const LEAVING = (ENTER_MS + HOLD_MS) / TOTAL_MS;
const PLAYBACK_RATE = 0.85;

/**
 * The ball is kicked, the picture stops, the name flies to the middle and stays three seconds,
 * then the video starts again. People who ask for less motion see the last picture with the name.
 */
export function HomeHero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = root.current;
    const video = hero?.querySelector('video');
    if (!hero || !video || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let running: Animation[] = [];
    const stop = () => {
      for (const animation of running) animation.cancel();
      running = [];
    };
    const replay = async () => {
      video.currentTime = 0;
      try {
        await video.play();
        stop();
      } catch {
        // The browser refused to play. The name stays on the first picture.
      }
    };
    const showName = () => {
      running = [...hero.querySelectorAll<HTMLElement>('[data-motion]')].map((part) =>
        part.animate(FRAMES[part.dataset['motion'] as Part], { duration: TOTAL_MS, fill: 'both' }),
      );
      running[0]?.finished.then(replay, () => undefined);
    };

    video.playbackRate = PLAYBACK_RATE;
    video.addEventListener('ended', showName);
    return () => {
      video.removeEventListener('ended', showName);
      stop();
    };
  }, []);

  return (
    <section className="hero" ref={root} aria-label="Giới thiệu">
      <picture>
        <source srcSet="/media/phan-dau-cuoi.jpg" media="(prefers-reduced-motion: reduce)" />
        <img className="hero-first" src="/media/phan-dau-dau.jpg" alt="" data-motion="first" />
      </picture>
      <video
        src="/media/phan-dau.mp4"
        poster="/media/phan-dau-dau.jpg"
        muted
        autoPlay
        playsInline
        aria-hidden="true"
      />
      <div className="hero-shade" data-motion="shade" />
      <div className="hero-name">
        <h1 data-motion="name">
          <span>Nam Thái</span>{' '}
          <span className="hero-store">
            <i>Store</i>
          </span>
        </h1>
        <p data-motion="slogan">Trang bị đam mê, chinh phục thử thách.</p>
      </div>
      <p className="hero-scroll" aria-hidden="true">
        Cuộn để khám phá
      </p>
    </section>
  );
}

type Part = 'name' | 'slogan' | 'shade' | 'first';

const FRAMES: Record<Part, Keyframe[]> = {
  name: [
    {
      opacity: 0,
      transform: 'translateX(55vw) scale(1.25)',
      filter: 'blur(16px)',
      easing: 'cubic-bezier(.16, 1, .3, 1)',
    },
    { opacity: 1, transform: 'none', filter: 'blur(0)', offset: ENTERED },
    { opacity: 1, transform: 'none', filter: 'blur(0)', offset: LEAVING },
    { opacity: 0, transform: 'none', filter: 'blur(6px)' },
  ],
  slogan: [
    { opacity: 0, transform: 'translateY(14px)' },
    { opacity: 0, transform: 'translateY(14px)', offset: ENTERED * 0.6 },
    { opacity: 1, transform: 'none', offset: ENTERED * 1.3 },
    { opacity: 1, transform: 'none', offset: LEAVING },
    { opacity: 0, transform: 'none' },
  ],
  shade: [
    { opacity: 0 },
    { opacity: 1, offset: ENTERED },
    { opacity: 1, offset: LEAVING },
    { opacity: 0 },
  ],
  first: [{ opacity: 0 }, { opacity: 0, offset: LEAVING }, { opacity: 1 }],
};
