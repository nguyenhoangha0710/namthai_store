import { useEffect, useRef, useState } from 'react';
import { useMedia } from '../shared/ui/use-media';

const ENTER_MS = 900;
const HOLD_MS = 3000;
const LEAVE_MS = 600;
const TOTAL_MS = ENTER_MS + HOLD_MS + LEAVE_MS;
const ENTERED = ENTER_MS / TOTAL_MS;
const LEAVING = (ENTER_MS + HOLD_MS) / TOTAL_MS;
const CHECK_MS = 1000;

type Clip = {
  readonly video: string;
  readonly rate: number;
  readonly first: string;
  readonly last: string;
};

const WIDE: Clip = {
  video: '/media/phan-dau.mp4',
  rate: 0.85,
  first: '/media/phan-dau-dau.jpg',
  last: '/media/phan-dau-cuoi.jpg',
};
// The same kick, framed for a phone. Cutting the wide video to that shape loses the player.
// It is small enough for mobile data, and already slowed down, so the phone plays it as it is.
const TALL: Clip = {
  video: '/media/phan-dau-doc.mp4',
  rate: 1,
  first: '/media/phan-dau-doc-dau.jpg',
  last: '/media/phan-dau-doc-cuoi.jpg',
};

/**
 * The ball is kicked, the picture stops, the name flies to the middle and stays three seconds,
 * then the video starts again. Where motion is unwanted or the browser refuses to play, as an
 * iPhone saving power does, the last picture shows with the name.
 *
 * Phones pause a video by themselves when it scrolls away, the menu covers it or another app
 * opens, and do not start it again. So the page looks once a second and starts over when it can be
 * seen. Some browsers also draw a play button on a video that is not playing, so a picture takes its
 * place whenever it stops.
 */
export function HomeHero() {
  const root = useRef<HTMLElement>(null);
  const clip = useMedia('(max-aspect-ratio: 2/3)') ? TALL : WIDE;
  const calm = useMedia('(prefers-reduced-motion: reduce)');
  const [refused, setRefused] = useState(false);
  const [shown, setShown] = useState<Shown>('first');
  const still = calm || refused;

  useEffect(() => {
    const hero = root.current;
    const video = hero?.querySelector('video');
    if (!hero || !video) return;

    let running: Animation[] = [];
    let naming = false;
    const stop = () => {
      for (const animation of running) animation.cancel();
      running = [];
    };
    const play = async () => {
      try {
        await video.play();
        stop();
      } catch (error) {
        // Leaving the page also interrupts playing, but is not a refusal.
        if (error instanceof DOMException && error.name === 'NotAllowedError') setRefused(true);
      }
    };
    const keepPlaying = () => {
      const seen = !document.hidden && hero.getBoundingClientRect().bottom > 0;
      if (!seen || !video.paused || naming) return;
      video.currentTime = 0;
      void play();
    };
    const replay = () => {
      naming = false;
      setShown('first');
      keepPlaying();
    };
    const showVideo = () => setShown('video');
    const showPicture = () => {
      if (!video.ended) setShown('first');
    };
    const showName = () => {
      naming = true;
      setShown('last');
      running = [...hero.querySelectorAll<HTMLElement>('[data-motion]')].map((part) =>
        part.animate(FRAMES[part.dataset['motion'] as Part], { duration: TOTAL_MS, fill: 'both' }),
      );
      running[0]?.finished.then(replay, () => undefined);
    };

    video.playbackRate = clip.rate;
    video.addEventListener('playing', showVideo);
    video.addEventListener('pause', showPicture);
    video.addEventListener('ended', showName);
    void play();
    const check = setInterval(keepPlaying, CHECK_MS);
    return () => {
      clearInterval(check);
      video.removeEventListener('playing', showVideo);
      video.removeEventListener('pause', showPicture);
      video.removeEventListener('ended', showName);
      stop();
    };
  }, [clip, still]);

  return (
    <section
      className={still ? 'hero hero-still' : 'hero'}
      data-shown={still ? 'last' : shown}
      ref={root}
      aria-label="Giới thiệu"
    >
      <img src={clip.last} alt="" />
      {!still && (
        <video
          key={clip.video}
          src={clip.video}
          muted
          autoPlay
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
        />
      )}
      {!still && <img className="hero-first" src={clip.first} alt="" data-motion="first" />}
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

type Shown = 'first' | 'video' | 'last';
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
