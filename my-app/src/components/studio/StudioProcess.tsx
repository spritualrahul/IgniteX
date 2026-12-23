'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { steps } from '@/data/process';

const images = ['stairs', 'sketch', 'development', 'flight', 'support'];
export default function StudioProcess() {
  const [current, set] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = rail.current!;
    let observer: IntersectionObserver;
    function watch() {
      observer?.disconnect();
      const inset = Math.floor(window.innerHeight * 0.47);
      observer = new IntersectionObserver(
        (entries) => {
          if (window.matchMedia('(min-width: 741px)').matches)
            for (const entry of entries)
              if (entry.isIntersecting) set(Number((entry.target as HTMLElement).dataset.step));
        },
        { rootMargin: '-' + inset + 'px 0px' },
      );
      Array.from(element.children).forEach((el) => observer.observe(el));
    }
    watch();
    window.addEventListener('resize', watch);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', watch);
    };
  }, []);
  return (
    <section className="ix-process wrap space">
      <h2 className="display">
        How we <em>work.</em>
      </h2>
      <div className="ix-steps">
        <div className="ix-story">
          <div className="ix-stepart" data-step={current}>
            {images.map((name, i) => (
              <Image
                key={name}
                alt=""
                fill
                sizes="(max-width:740px) 90vw,42vw"
                src={'/studio/' + name + '.webp'}
                data-show={current === i}
              />
            ))}
            <span aria-hidden="true" key={current}>
              0{current + 1}
            </span>
          </div>
          <div className="ix-track">
            <motion.i animate={{ scaleX: (current + 1) / steps.length }} />
          </div>
        </div>
        <div ref={rail} className="ix-timeline">
          {steps.map(([title, text], i) => (
            <article key={title} data-step={i} data-selected={i === current}>
              <h3>
                <button aria-pressed={i === current} onClick={() => set(i)}>
                  <small>0{i + 1}</small>
                  {title}
                </button>
              </h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
