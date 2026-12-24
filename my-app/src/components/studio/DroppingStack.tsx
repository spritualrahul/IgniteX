'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import { plans, price, services } from '@/data/pricing';

export interface DroppingCardItem {
  id: string;
  title: string;
  rate: string;
  color: string;
  ink?: string;
  image: string;
  alt: string;
  items: string[];
  href: string;
}

const CARD_THEMES: ReadonlyArray<{ color: string; ink?: string }> = [
  { color: '#f4b84d' },
  { color: '#f2f1ee' },
  { color: '#7c4ee4', ink: '#ffffff' },
  { color: '#c9a9f6' },
];

function splitScopeBullets(scope: string): string[] {
  return scope
    .split(/,\s+|\s+and\s+/i)
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
}

export const SERVICE_STACK_CARDS: DroppingCardItem[] = services.map((s, idx) => {
  const theme = CARD_THEMES[idx % CARD_THEMES.length];
  return {
    id: s.id,
    title: `${s.title}.`,
    rate: `From ${price(s.id)}`,
    color: theme.color,
    ink: theme.ink,
    image: s.image,
    alt: s.title,
    items: splitScopeBullets(plans[s.id].scope),
    href: s.href,
  };
});

interface DroppingStackProps {
  cards?: DroppingCardItem[];
  activeIndex?: number;
  onSelectIndex?: (index: number) => void;
  variant?: 'standalone' | 'inline';
  autoplaySeconds?: number;
  paused?: boolean;
}

/**
 * Interactive dropping cards stack powered by GSAP.
 * Front card drops down, remaining cards step forward, and the dropped card
 * slides back beneath the pile; supports jumping to any card from a paired
 * list, drag-to-throw, keyboard arrows, scroll-triggered intro, and reduced motion.
 */
export default function DroppingStack({
  cards = SERVICE_STACK_CARDS,
  activeIndex,
  onSelectIndex,
  variant = 'standalone',
  autoplaySeconds = 2.4,
  paused = false,
}: DroppingStackProps) {
  const n = cards.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const deckRef = useRef<HTMLDivElement>(null);

  const gsapRef = useRef<typeof import('gsap').gsap | null>(null);
  const orderRef = useRef<HTMLElement[]>([]);
  const currentIdxRef = useRef(0);
  const busyRef = useRef(false);
  const reduceRef = useRef(false);
  const isVisibleRef = useRef(false);
  const isHoveredRef = useRef(false);
  const pausedPropRef = useRef(paused);
  const introDoneRef = useRef(false);
  const autoRef = useRef<gsap.core.Tween | null>(null);
  const activeTlRef = useRef<gsap.core.Timeline | null>(null);
  const onSelectRef = useRef(onSelectIndex);

  useEffect(() => {
    onSelectRef.current = onSelectIndex;
  }, [onSelectIndex]);

  const getOffset = useCallback(() => {
    const deck = deckRef.current;
    if (!deck) return 18;
    return parseFloat(getComputedStyle(deck).getPropertyValue('--offset')) || 18;
  }, []);

  const getSlot = useCallback(
    (k: number) => {
      const off = getOffset();
      return {
        x: k * off,
        y: k * off,
        scale: 1 - k * 0.015,
        rotation: 0,
        zIndex: n - k,
        autoAlpha: k > 3 ? 0 : 1,
      };
    },
    [getOffset, n],
  );

  const placeCards = useCallback(() => {
    const gsap = gsapRef.current;
    if (!gsap) return;
    orderRef.current.forEach((card, k) => gsap.set(card, getSlot(k)));
  }, [getSlot]);

  const stopAuto = useCallback(() => {
    autoRef.current?.kill();
    autoRef.current = null;
  }, []);

  const nextRef = useRef<(notify?: boolean) => void>(() => {});

  const restartAuto = useCallback(() => {
    stopAuto();
    const gsap = gsapRef.current;
    if (
      !gsap ||
      !autoplaySeconds ||
      reduceRef.current ||
      isHoveredRef.current ||
      pausedPropRef.current ||
      !isVisibleRef.current ||
      n <= 1
    ) {
      return;
    }
    autoRef.current = gsap.delayedCall(autoplaySeconds, () => {
      nextRef.current(true);
    });
  }, [autoplaySeconds, n, stopAuto]);

  useEffect(() => {
    pausedPropRef.current = paused;
    if (paused) stopAuto();
    else restartAuto();
  }, [paused, restartAuto, stopAuto]);

  const animateTitleIn = useCallback((card: HTMLElement, delay: number) => {
    const gsap = gsapRef.current;
    if (!gsap || reduceRef.current) return;
    const title = card.querySelector<HTMLElement>('.ix-stack__title');
    const listItems = card.querySelectorAll<HTMLElement>('.ix-stack__list li');
    if (title) {
      gsap.fromTo(
        title,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, delay, ease: 'expo.out', overwrite: true },
      );
    }
    if (listItems.length) {
      gsap.fromTo(
        listItems,
        { x: 12, opacity: 0 },
        {
          x: 0,
          opacity: 0.85,
          duration: 0.55,
          delay: delay + 0.08,
          stagger: 0.04,
          ease: 'power3.out',
          overwrite: true,
        },
      );
    }
  }, []);

  const cardIndexOf = (el: HTMLElement) => Number(el.dataset.cardIndex || 0);

  const next = useCallback(
    (notify = true) => {
      const gsap = gsapRef.current;
      const deck = deckRef.current;
      if (!gsap || !deck || busyRef.current || orderRef.current.length < 2) return;
      busyRef.current = true;

      const front = orderRef.current[0];
      const nextOrder = [...orderRef.current.slice(1), front];
      orderRef.current = nextOrder;
      const newIdx = cardIndexOf(nextOrder[0]);
      currentIdxRef.current = newIdx;
      if (notify) onSelectRef.current?.(newIdx);

      const H = deck.offsetHeight || 260;
      const off = getOffset();
      const d = reduceRef.current ? 0.01 : 1;

      activeTlRef.current?.kill();
      const tl = gsap.timeline({
        onComplete: () => {
          busyRef.current = false;
        },
      });
      activeTlRef.current = tl;

      tl.to(
        front,
        { y: H * 1.25, x: -off * 2, rotation: -7, duration: 0.55 * d, ease: 'power3.in' },
        0,
      )
        .add(() => {
          nextOrder.slice(0, n - 1).forEach((card, k) => {
            gsap.to(card, {
              ...getSlot(k),
              duration: 0.8 * d,
              ease: 'expo.out',
              delay: k * 0.05 * d,
            });
          });
        }, 0.18 * d)
        .set(front, { zIndex: 0 }, 0.55 * d)
        .fromTo(
          front,
          { y: H * 1.25, x: getSlot(n - 1).x + off * 2, rotation: 5 },
          { ...getSlot(n - 1), duration: 0.9 * d, ease: 'expo.out' },
          0.56 * d,
        );

      animateTitleIn(nextOrder[0], 0.3 * d);
      restartAuto();
    },
    [animateTitleIn, getOffset, getSlot, n, restartAuto],
  );

  const prev = useCallback(
    (notify = true) => {
      const gsap = gsapRef.current;
      const deck = deckRef.current;
      if (!gsap || !deck || busyRef.current || orderRef.current.length < 2) return;
      busyRef.current = true;

      const back = orderRef.current[n - 1];
      const nextOrder = [back, ...orderRef.current.slice(0, n - 1)];
      orderRef.current = nextOrder;
      const newIdx = cardIndexOf(back);
      currentIdxRef.current = newIdx;
      if (notify) onSelectRef.current?.(newIdx);

      const H = deck.offsetHeight || 260;
      const d = reduceRef.current ? 0.01 : 1;

      activeTlRef.current?.kill();
      const tl = gsap.timeline({
        onComplete: () => {
          busyRef.current = false;
        },
      });
      activeTlRef.current = tl;

      tl.to(back, { y: H * 1.25, rotation: 5, duration: 0.45 * d, ease: 'power3.in' }, 0)
        .set(back, { zIndex: n + 1 })
        .add(() => {
          nextOrder.slice(1).forEach((card, k) => {
            gsap.to(card, {
              ...getSlot(k + 1),
              duration: 0.8 * d,
              ease: 'expo.out',
              delay: k * 0.04 * d,
            });
          });
        }, 0.1 * d)
        .to(back, { ...getSlot(0), zIndex: n + 1, duration: 0.85 * d, ease: 'expo.out' }, 0.46 * d)
        .add(() => {
          nextOrder.forEach((card, k) => gsap.set(card, { zIndex: n - k }));
        });

      animateTitleIn(back, 0.5 * d);
      restartAuto();
    },
    [animateTitleIn, getSlot, n, restartAuto],
  );

  const jumpTo = useCallback(
    (targetIdx: number) => {
      const gsap = gsapRef.current;
      const deck = deckRef.current;
      if (!gsap || !deck || !orderRef.current.length || targetIdx === currentIdxRef.current) return;

      const posInOrder = orderRef.current.findIndex((el) => cardIndexOf(el) === targetIdx);
      if (posInOrder === -1) return;
      if (posInOrder === 1 && !busyRef.current) {
        next(false);
        return;
      }
      if (posInOrder === n - 1 && !busyRef.current) {
        prev(false);
        return;
      }

      activeTlRef.current?.kill();
      busyRef.current = true;

      const oldFront = orderRef.current[0];
      const allCards = Array.from(deck.querySelectorAll<HTMLElement>('.ix-stack__card'));
      const newOrder = [...allCards.slice(targetIdx), ...allCards.slice(0, targetIdx)];
      orderRef.current = newOrder;
      currentIdxRef.current = targetIdx;

      const targetCard = newOrder[0];
      const H = deck.offsetHeight || 260;
      const off = getOffset();
      const d = reduceRef.current ? 0.01 : 1;

      const tl = gsap.timeline({
        onComplete: () => {
          busyRef.current = false;
        },
      });
      activeTlRef.current = tl;

      tl.to(
        oldFront,
        { y: H * 1.15, x: -off * 2, rotation: -7, duration: 0.42 * d, ease: 'power3.in' },
        0,
      )
        .add(() => {
          newOrder.slice(1).forEach((card, k) => {
            gsap.set(card, { ...getSlot(k + 1) });
          });
        }, 0.16 * d)
        .set(targetCard, { zIndex: n + 1 }, 0.16 * d)
        .fromTo(
          targetCard,
          { y: H * 1.15, x: off * 2, rotation: 5, autoAlpha: 1 },
          { ...getSlot(0), zIndex: n + 1, duration: 0.78 * d, ease: 'expo.out' },
          0.18 * d,
        )
        .add(() => {
          newOrder.forEach((card, k) => gsap.set(card, { zIndex: n - k }));
        });

      animateTitleIn(targetCard, 0.28 * d);
      restartAuto();
    },
    [animateTitleIn, getOffset, getSlot, n, next, prev, restartAuto],
  );

  useEffect(() => {
    nextRef.current = next;
  }, [next]);

  useEffect(() => {
    if (activeIndex === undefined || activeIndex < 0 || activeIndex >= n) return;
    if (!gsapRef.current || activeIndex === currentIdxRef.current) return;
    jumpTo(activeIndex);
  }, [activeIndex, jumpTo, n]);

  useEffect(() => {
    const root = rootRef.current;
    const deck = deckRef.current;
    if (!root || !deck || n === 0) return;

    const rootEl = root;
    const deckEl = deck;
    let disposed = false;
    let dragging = false;
    let sx = 0;
    let sy = 0;
    let introTimer: gsap.core.Tween | null = null;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;

    reduceRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    orderRef.current = Array.from(deckEl.querySelectorAll<HTMLElement>('.ix-stack__card'));

    const onPointerDown = (e: PointerEvent) => {
      if (busyRef.current || (e.target as HTMLElement).closest('a, button')) return;
      dragging = true;
      sx = e.clientX;
      sy = e.clientY;
      stopAuto();
      deckEl.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      const gsap = gsapRef.current;
      if (!dragging || !gsap || !orderRef.current.length) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      gsap.to(orderRef.current[0], {
        x: dx,
        y: dy,
        rotation: dx * 0.03,
        duration: 0.3,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    };

    const onPointerUp = (e: PointerEvent) => {
      const gsap = gsapRef.current;
      if (!dragging) return;
      dragging = false;
      const dist = Math.hypot(e.clientX - sx, e.clientY - sy);
      if (dist > deckEl.offsetHeight * 0.25) {
        nextRef.current(true);
      } else if (gsap && orderRef.current.length) {
        gsap.to(orderRef.current[0], {
          ...getSlot(0),
          duration: reduceRef.current ? 0.01 : 0.8,
          ease: 'elastic.out(1, 0.6)',
        });
        restartAuto();
      }
    };

    const onPointerEnter = () => {
      isHoveredRef.current = true;
      stopAuto();
    };
    const onPointerLeave = () => {
      isHoveredRef.current = false;
      restartAuto();
    };
    const onFocusIn = () => {
      isHoveredRef.current = true;
      stopAuto();
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!rootEl.contains(e.relatedTarget as Node | null)) {
        isHoveredRef.current = false;
        restartAuto();
      }
    };

    async function init() {
      const { gsap } = await import('gsap');
      if (disposed) return;
      gsapRef.current = gsap;

      placeCards();

      const imgs = Array.from(deckEl.querySelectorAll('img'));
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
              placeCards();
              return;
            }
            const H = deckEl.offsetHeight || 260;
            orderRef.current.slice(0, 4).forEach((card, k) => {
              gsap.fromTo(
                card,
                { ...getSlot(k), y: H * 1.3 + k * 36, rotation: k % 2 ? 6 : -6 },
                { ...getSlot(k), duration: 1.15, delay: (3 - k) * 0.09, ease: 'expo.out' },
              );
            });
            animateTitleIn(orderRef.current[0], 0.6);
            introTimer = gsap.delayedCall(1.4, restartAuto);
          } else {
            restartAuto();
          }
        },
        { threshold: 0.16 },
      );
      io.observe(rootEl);

      ro = new ResizeObserver(placeCards);
      ro.observe(deckEl);

      deckEl.addEventListener('pointerdown', onPointerDown);
      deckEl.addEventListener('pointermove', onPointerMove);
      deckEl.addEventListener('pointerup', onPointerUp);
      deckEl.addEventListener('pointercancel', onPointerUp);
      rootEl.addEventListener('pointerenter', onPointerEnter);
      rootEl.addEventListener('pointerleave', onPointerLeave);
      rootEl.addEventListener('focusin', onFocusIn);
      rootEl.addEventListener('focusout', onFocusOut);
    }

    void init();

    return () => {
      disposed = true;
      io?.disconnect();
      ro?.disconnect();
      introTimer?.kill();
      activeTlRef.current?.kill();
      stopAuto();
      deckEl.removeEventListener('pointerdown', onPointerDown);
      deckEl.removeEventListener('pointermove', onPointerMove);
      deckEl.removeEventListener('pointerup', onPointerUp);
      deckEl.removeEventListener('pointercancel', onPointerUp);
      rootEl.removeEventListener('pointerenter', onPointerEnter);
      rootEl.removeEventListener('pointerleave', onPointerLeave);
      rootEl.removeEventListener('focusin', onFocusIn);
      rootEl.removeEventListener('focusout', onFocusOut);
    };
  }, [animateTitleIn, getSlot, n, placeCards, restartAuto, stopAuto]);

  if (n === 0) return null;

  return (
    <div
      ref={rootRef}
      className={`ix-stack ${variant === 'inline' ? 'ix-stack--inline' : ''}`}
      role="region"
      aria-roledescription="carousel"
      aria-label="Service cards deck"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          next(true);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          prev(true);
        }
      }}
    >
      <div className="ix-stack__inner">
        <div ref={deckRef} className="ix-stack__deck">
          {cards.map((card, i) => {
            const style = {
              '--c': card.color,
              ...(card.ink ? { '--stack-ink': card.ink } : {}),
            } as CSSProperties;
            return (
              <article key={card.id} data-card-index={i} className="ix-stack__card" style={style}>
                <div className="ix-stack__img">
                  <Image
                    src={card.image}
                    alt={card.alt}
                    width={360}
                    height={248}
                    loading="eager"
                    sizes="(max-width: 740px) 36vw, 200px"
                    draggable={false}
                  />
                </div>
                <div className="ix-stack__right">
                  <span className="ix-stack__rate">{card.rate}</span>
                  <ul className="ix-stack__list">
                    {card.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div className="ix-stack__bottom">
                  <h3 className="ix-stack__title">{card.title}</h3>
                  <Link href={card.href} className="ix-stack__link" aria-label={`Explore ${card.title}`}>
                    <ArrowUpRight size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className="ix-stack__ui">
          <button
            type="button"
            className="ix-stack__btn"
            onClick={() => prev(true)}
            aria-label="Previous service card"
          >
            <ArrowLeft size={12} strokeWidth={2.2} />
          </button>
          <button
            type="button"
            className="ix-stack__btn ix-stack__btn--next"
            onClick={() => next(true)}
            aria-label="Next service card"
          >
            <ArrowRight size={12} strokeWidth={2.2} />
          </button>
        </div>
      </div>
    </div>
  );
}
