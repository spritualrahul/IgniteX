'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { BrowserFrame, type Project } from './Hero';

// Use names where a verified project has no usable standalone logo.
const brands = [
  ['Nivas by MB Furnishing', 'nivas-mb-furnishing.svg', '/work/nivas-by-mb-furnishing'],
  ['ONS', '', '/work/ons-clothing'],
  ['Bharat CFD Solution', 'bharat-cfd.svg', '/work/bharat-cfd-solution'],
  ['CHES Chennai', 'ches.jpeg', '/work/ches-chennai'],
  ['Stillwater Advisory', '', '/work/stillwater-advisory'],
  ['Lucent Wear', 'lucent.png', '/services/social-media-management'],
  ['Kalam Study Hall', 'kalam.png', '/work/kalam-study-hall'],
  ['Bacchus', '', '/work/bacchus-restaurant'],
];

export function Brands() {
  const row = useRef<HTMLDivElement>(null);
  const [paused, pause] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = row.current!;
    if (reduced || paused) return;
    let frame = 0,
      previous = 0,
      remainder = 0;
    const advance = (now: number) => {
      if (!el.matches(':hover,:focus-within,:active')) {
        const width = el.firstElementChild!.clientWidth;
        remainder += Math.min(50, now - previous) * 0.041;
        const dx = Math.floor(remainder);
        remainder -= dx;
        if (width && dx) el.scrollLeft = (el.scrollLeft + dx) % width;
      }
      previous = now;
      frame = requestAnimationFrame(advance);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(advance);
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [reduced, paused]);
  return (
    <section className="ix-brands wrap" aria-label="Clients">
      <div>
        <h2>Brands we’ve worked with</h2>
        <button
          className="ix-pause"
          aria-label={paused ? 'Play logos' : 'Pause logos'}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
      <div ref={row} className="ix-belt">
        {[0, 1, 2].map((copy) => (
          <div aria-hidden={copy ? true : undefined} key={copy}>
            {brands.map(([name, file, url]) => (
              <Link key={name} href={url} tabIndex={copy ? -1 : 0} aria-label={name} prefetch={false}>
                {file ? (
                  <Image
                    src={'/images/partners/' + file}
                    alt={name}
                    width={170}
                    height={72}
                    draggable={false}
                  />
                ) : (
                  name
                )}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export function Portfolio({ items }: { items: Project[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  function shift(delta: number) {
    const el = rail.current!;
    const next = (index + delta + items.length) % items.length;
    el.scrollTo({
      left: (el.children[next] as HTMLElement).offsetLeft,
      behavior: reduced ? 'instant' : 'smooth',
    });
  }
  return (
    <div className="ix-gallery">
      <div
        className="ix-rail"
        ref={rail}
        onScroll={(e) => {
          const el = e.currentTarget;
          const offsets = Array.from(el.children, (c) =>
            Math.abs((c as HTMLElement).offsetLeft - el.scrollLeft),
          );
          setIndex(offsets.indexOf(Math.min(...offsets)));
        }}
      >
        {items.map((p, i) => (
          <Link
            key={p.id}
            className="ix-case"
            href={'/work/' + p.id}
            onFocus={() => {
              if (rail.current)
                rail.current.scrollLeft = (rail.current.children[i] as HTMLElement).offsetLeft;
            }}
          >
            <div data-reveal className="ix-poster">
              <div data-zoom>
                {i % 2 ? (
                  <Image
                    src={p.image}
                    alt={p.alt}
                    width={1340}
                    height={700}
                    sizes="(max-width:740px) 80vw, 55vw"
                  />
                ) : (
                  <BrowserFrame project={p} />
                )}
              </div>
            </div>
            <div className="ix-caption">
              <div>
                <small>{p.industry}</small>
                <h3>{p.title}</h3>
              </div>
              <ArrowUpRight />
            </div>
          </Link>
        ))}
      </div>
      <div className="controls">
        <span aria-live="polite">
          <b key={index}>0{index + 1}</b> / 0{items.length}
        </span>
        <div className="ix-track">
          <motion.i animate={{ x: index * 100 + '%' }} style={{ width: 100 / items.length + '%' }} />
        </div>
        <button aria-label="Previous case study" onClick={() => shift(-1)}>
          <ArrowLeft />
        </button>
        <button aria-label="Next case study" onClick={() => shift(1)}>
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
