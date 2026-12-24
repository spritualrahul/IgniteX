'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface RadialCardItem {
  id: string;
  image: string;
  alt: string;
  label: string;
  title?: string;
  subtitle?: string;
  imagePosition?: string;
}

interface RadialCardsProps {
  items: RadialCardItem[];
  ariaLabel?: string;
  itemNoun?: string;
  autoplaySeconds?: number;
}

const wrapDelta = (distance: number, total: number) => {
  if (total <= 1) return 0;
  const wrapped = ((distance % total) + total) % total;
  return wrapped > total / 2 ? wrapped - total : wrapped;
};

/**
 * Interactive polaroid radial wheel slider powered by GSAP.
 * Supports pointer drag with momentum snap, card click selection,
 * keyboard arrow navigation, scroll-triggered intro, and reduced motion.
 */
export default function RadialCards({
  items,
  ariaLabel = 'Team showcase',
  itemNoun = 'item',
  autoplaySeconds = 2.8,
}: RadialCardsProps) {
  const n = items.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const wheelRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const gsapRef = useRef<typeof import('gsap').gsap | null>(null);
  const stateRef = useRef({ pos: 0, spread: 1, lift: 1, rise: 0 });
  const currentRef = useRef(0);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const liftTlRef = useRef<gsap.core.Timeline | null>(null);
  const autoRef = useRef<gsap.core.Tween | null>(null);
  const introDoneRef = useRef(false);
  const isVisibleRef = useRef(false);
  const isPausedRef = useRef(false);
  const reduceRef = useRef(false);

  const renderWheel = useCallback(() => {
    const root = rootRef.current;
    const wheel = wheelRef.current;
    const gsap = gsapRef.current;
    if (!root || !wheel || !gsap || n === 0) return;

    const cards = Array.from(wheel.querySelectorAll<HTMLElement>('.ix-radial__card'));
    if (!cards.length) return;
    const w = cards[0].offsetWidth;
    if (!w) return;

    const css = getComputedStyle(root);
    const step = parseFloat(css.getPropertyValue('--step')) || 16;
    const rx = parseFloat(css.getPropertyValue('--radius-x')) || 4.6;
    const R = w * rx;
    const state = stateRef.current;

    cards.forEach((card, i) => {
      const d = wrapDelta(i - state.pos, n);
      const ang = d * step * state.spread;
      const rad = (ang * Math.PI) / 180;
      const near = Math.max(0, 1 - Math.abs(d));
      const x = Math.sin(rad) * R;
      const y =
        (1 - Math.cos(rad)) * R -
        near * w * 0.08 * state.lift +
        state.rise * w * (3 + Math.abs(d) * 0.6);
      const hidden = n > 2 && (Math.abs(d) > n / 2 - 0.7 || Math.abs(ang) > 68);

      gsap.set(card, {
        x,
        y,
        rotation: ang,
        scale: 1 + near * 0.06 * state.lift,
        zIndex: 100 - Math.round(Math.abs(d) * 10),
        autoAlpha: hidden ? 0 : 1,
      });

      const img = card.querySelector<HTMLElement>('img');
      if (img) {
        gsap.set(img, { xPercent: -d * 6 });
      }
    });
  }, [n]);

  const stopAuto = useCallback(() => {
    autoRef.current?.kill();
    autoRef.current = null;
  }, []);

  const goToRef = useRef<(target: number, dur?: number) => void>(() => {});

  const restartAuto = useCallback(() => {
    stopAuto();
    const gsap = gsapRef.current;
    if (
      !gsap ||
      !autoplaySeconds ||
      reduceRef.current ||
      isPausedRef.current ||
      !isVisibleRef.current ||
      n <= 1
    ) {
      return;
    }
    autoRef.current = gsap.delayedCall(autoplaySeconds, () => {
      goToRef.current(currentRef.current + 1);
    });
  }, [autoplaySeconds, n, stopAuto]);

  const goTo = useCallback(
    (target: number, dur = 0.95) => {
      const gsap = gsapRef.current;
      if (!gsap || n === 0) return;

      tweenRef.current?.kill();
      liftTlRef.current?.kill();

      const rounded = Math.round(target);
      currentRef.current = rounded;
      const idx = ((rounded % n) + n) % n;
      setActiveIndex(idx);

      const duration = reduceRef.current ? 0.01 : dur;
      tweenRef.current = gsap.to(stateRef.current, {
        pos: rounded,
        duration,
        ease: 'power3.inOut',
        onUpdate: renderWheel,
      });

      if (!reduceRef.current) {
        liftTlRef.current = gsap
          .timeline()
          .to(stateRef.current, { lift: 0.4, duration: duration * 0.45, ease: 'power2.out' })
          .to(stateRef.current, { lift: 1, duration: duration * 0.55, ease: 'power2.inOut' });
      }

      restartAuto();
    },
    [n, renderWheel, restartAuto],
  );

  useEffect(() => {
    goToRef.current = goTo;
  }, [goTo]);

  // Animate the counter digit whenever the active card changes
  const firstCounterRender = useRef(true);
  useEffect(() => {
    if (firstCounterRender.current) {
      firstCounterRender.current = false;
      return;
    }
    const gsap = gsapRef.current;
    const el = countRef.current;
    if (!gsap || !el || reduceRef.current) return;
    gsap.fromTo(
      el,
      { yPercent: 60, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out', overwrite: true },
    );
  }, [activeIndex]);

  useEffect(() => {
    const root = rootRef.current;
    const wheel = wheelRef.current;
    if (!root || !wheel || n === 0) return;

    const rootEl = root;
    const wheelEl = wheel;
    let disposed = false;
    let dragging = false;
    let sx = 0;
    let sPos = 0;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    let dragDistance = 0;
    let downCardIndex: number | null = null;
    let introTimer: gsap.core.Tween | null = null;
    let introRiseTween: gsap.core.Tween | null = null;
    let introSpreadTween: gsap.core.Tween | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let io: IntersectionObserver | null = null;

    reduceRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const getCardWidth = () =>
      wheelEl.querySelector<HTMLElement>('.ix-radial__card')?.offsetWidth || 200;

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button, a')) return;
      dragging = true;
      sx = lastX = e.clientX;
      sPos = stateRef.current.pos;
      lastT = performance.now();
      velocity = 0;
      dragDistance = 0;

      const cardEl = (e.target as HTMLElement).closest<HTMLElement>('[data-card-index]');
      downCardIndex = cardEl ? Number(cardEl.dataset.cardIndex) : null;

      tweenRef.current?.kill();
      liftTlRef.current?.kill();
      stopAuto();
      rootEl.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      const w = getCardWidth();
      dragDistance = Math.max(dragDistance, Math.abs(e.clientX - sx));
      velocity = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      stateRef.current.pos = sPos - (e.clientX - sx) / (w * 1.1);
      renderWheel();
    };

    const onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      const w = getCardWidth();
      if (dragDistance < 6 && downCardIndex !== null) {
        const currentWrapped = ((currentRef.current % n) + n) % n;
        const delta = wrapDelta(downCardIndex - currentWrapped, n);
        goToRef.current(currentRef.current + delta);
        return;
      }
      goToRef.current(Math.round(stateRef.current.pos - (velocity * 260) / w), 1.1);
    };

    const onPointerEnter = () => {
      isPausedRef.current = true;
      stopAuto();
    };
    const onPointerLeave = () => {
      isPausedRef.current = false;
      restartAuto();
    };
    const onFocusIn = () => {
      isPausedRef.current = true;
      stopAuto();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!rootEl.contains(e.relatedTarget as Node | null)) {
        isPausedRef.current = false;
        restartAuto();
      }
    };

    async function init() {
      const { gsap } = await import('gsap');
      if (disposed) return;
      gsapRef.current = gsap;

      renderWheel();

      const imgs = Array.from(wheelEl.querySelectorAll('img'));
      await Promise.all(imgs.map((img) => img.decode().catch(() => {})));
      if (disposed) return;

      io = new IntersectionObserver(
        ([entry]) => {
          isVisibleRef.current = entry.isIntersecting;
          if (!entry.isIntersecting) {
            stopAuto();
            return;
          }
          if (!introDoneRef.current) {
            introDoneRef.current = true;
            if (reduceRef.current) {
              renderWheel();
              return;
            }
            stateRef.current.spread = 0.15;
            stateRef.current.pos = -2;
            stateRef.current.rise = 1;
            renderWheel();
            introRiseTween = gsap.to(stateRef.current, {
              rise: 0,
              duration: 1.2,
              ease: 'expo.out',
              onUpdate: renderWheel,
            });
            introSpreadTween = gsap.to(stateRef.current, {
              spread: 1,
              pos: 0,
              duration: 1.7,
              ease: 'expo.inOut',
              onUpdate: renderWheel,
            });
            introTimer = gsap.delayedCall(1.8, restartAuto);
          } else {
            restartAuto();
          }
        },
        { threshold: 0.18 },
      );
      io.observe(rootEl);

      resizeObserver = new ResizeObserver(renderWheel);
      resizeObserver.observe(rootEl);

      rootEl.addEventListener('pointerdown', onPointerDown);
      rootEl.addEventListener('pointermove', onPointerMove);
      rootEl.addEventListener('pointerup', onPointerUp);
      rootEl.addEventListener('pointercancel', onPointerUp);
      rootEl.addEventListener('pointerenter', onPointerEnter);
      rootEl.addEventListener('pointerleave', onPointerLeave);
      rootEl.addEventListener('focusin', onFocusIn);
      rootEl.addEventListener('focusout', onFocusOut);
    }

    void init();

    return () => {
      disposed = true;
      io?.disconnect();
      resizeObserver?.disconnect();
      tweenRef.current?.kill();
      liftTlRef.current?.kill();
      introTimer?.kill();
      introRiseTween?.kill();
      introSpreadTween?.kill();
      stopAuto();
      rootEl.removeEventListener('pointerdown', onPointerDown);
      rootEl.removeEventListener('pointermove', onPointerMove);
      rootEl.removeEventListener('pointerup', onPointerUp);
      rootEl.removeEventListener('pointercancel', onPointerUp);
      rootEl.removeEventListener('pointerenter', onPointerEnter);
      rootEl.removeEventListener('pointerleave', onPointerLeave);
      rootEl.removeEventListener('focusin', onFocusIn);
      rootEl.removeEventListener('focusout', onFocusOut);
    };
  }, [n, renderWheel, restartAuto, stopAuto]);

  if (n === 0) return null;

  const activeItem = items[activeIndex];
  const countFormatted = String(activeIndex + 1).padStart(2, '0');
  const totalFormatted = String(n).padStart(2, '0');

  return (
    <div
      ref={rootRef}
      className="ix-radial"
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          goTo(currentRef.current + 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goTo(currentRef.current - 1);
        }
      }}
    >
      <div ref={wheelRef} className="ix-radial__wheel">
        {items.map((item, i) => (
          <figure
            key={item.id}
            data-card-index={i}
            className="ix-radial__card"
            aria-current={i === activeIndex ? 'true' : undefined}
          >
            <div className="ix-radial__img">
              <Image
                src={item.image}
                alt={item.alt}
                width={400}
                height={432}
                loading="eager"
                sizes="(max-width: 740px) 44vw, 260px"
                draggable={false}
                style={item.imagePosition ? { objectPosition: item.imagePosition } : undefined}
              />
            </div>
            <figcaption className="ix-radial__label">
              {item.label}
              {(item.title || item.subtitle) && (
                <span className="sr-only">
                  {item.title ? ` — ${item.title}` : ''}
                  {item.subtitle ? `, ${item.subtitle}` : ''}
                </span>
              )}
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="ix-radial__footer">
        {(activeItem.title || activeItem.subtitle) && (
          <div className="ix-radial__meta" key={activeItem.id} aria-live="polite">
            {activeItem.title && <strong>{activeItem.title}</strong>}
            {activeItem.subtitle && <span>{activeItem.subtitle}</span>}
          </div>
        )}
        <div className="ix-radial__ui">
          <button
            type="button"
            className="ix-radial__btn"
            onClick={() => goTo(currentRef.current - 1)}
            aria-label={`Previous ${itemNoun}`}
          >
            Prev
          </button>
          <span className="ix-radial__count">
            <b ref={countRef}>{countFormatted}</b> / {totalFormatted}
          </span>
          <button
            type="button"
            className="ix-radial__btn ix-radial__btn--next"
            onClick={() => goTo(currentRef.current + 1)}
            aria-label={`Next ${itemNoun}`}
          >
            Next
          </button>
        </div>
      </div>
      <noscript>
        <style>
          {
            '.ix-radial{min-height:auto;padding:32px 20px}.ix-radial__wheel{position:static;width:auto;height:auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:16px}.ix-radial__card{position:static;width:100%;margin:0}.ix-radial__footer{position:static;transform:none;width:100%;margin-top:24px}.ix-radial__ui{display:none}'
          }
        </style>
      </noscript>
    </div>
  );
}
