'use client';

import { Fragment, useEffect, useRef } from 'react';

interface FocusPhraseProps {
  sentence: string;
  eyebrow?: string;
}

interface WordBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

const LERP = 0.14;
const STRETCH = 0.55;
const HOLD_FRAMES = 40;
const PAD_X = 10;
const PAD_Y = 5;

/**
 * Centred display sentence whose words stay blurred until a camera-style
 * focus frame travels across them, computing sharpness geometrically from
 * the box overlap between frame and word on each animation frame.
 */
export default function FocusPhrase({ sentence, eyebrow = 'In focus' }: FocusPhraseProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const targetIndexRef = useRef(0);
  const holdCounterRef = useRef(0);

  const words = sentence.trim().split(/\s+/).filter(Boolean);

  useEffect(() => {
    const stage = stageRef.current;
    const frameEl = frameRef.current;
    if (!stage || !frameEl || words.length === 0) return;

    const wordEls = wordRefs.current.slice(0, words.length).filter(Boolean) as HTMLSpanElement[];
    if (!wordEls.length) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let rafId = 0;
    let isVisible = true;
    let boxes: WordBox[] = [];

    const frame = { x: 0, y: 0, w: 0, h: 0, initialized: false };

    const applySharpAll = () => {
      frameEl.style.opacity = '0';
      for (const el of wordEls) {
        el.style.filter = 'none';
        el.style.opacity = '1';
      }
    };

    const measure = () => {
      const stageRect = stage.getBoundingClientRect();
      boxes = wordEls.map((el) => {
        const r = el.getBoundingClientRect();
        const left = r.left - stageRect.left;
        const top = r.top - stageRect.top;
        return {
          left,
          top,
          right: left + r.width,
          bottom: top + r.height,
          width: r.width,
          height: r.height,
        };
      });

      const current = boxes[targetIndexRef.current % boxes.length];
      if (!current) return;

      if (!frame.initialized) {
        frame.x = current.left - PAD_X;
        frame.y = current.top - PAD_Y;
        frame.w = current.width + PAD_X * 2;
        frame.h = current.height + PAD_Y * 2;
        frame.initialized = true;
      }
    };

    const tick = () => {
      if (disposed || motionQuery.matches || !isVisible) {
        rafId = 0;
        return;
      }
      if (!boxes.length) measure();
      const target = boxes[targetIndexRef.current % boxes.length];
      if (!target) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const targetX = target.left - PAD_X;
      const targetY = target.top - PAD_Y;
      const targetW = target.width + PAD_X * 2;
      const targetH = target.height + PAD_Y * 2;

      const dx = targetX - frame.x;
      const dy = targetY - frame.y;

      frame.x += dx * LERP;
      frame.y += dy * LERP;
      frame.w += (targetW + Math.abs(dx) * STRETCH - frame.w) * LERP;
      frame.h += (targetH - frame.h) * LERP;

      frameEl.style.opacity = '1';
      frameEl.style.transform = `translate3d(${frame.x.toFixed(2)}px, ${frame.y.toFixed(2)}px, 0)`;
      frameEl.style.width = `${frame.w.toFixed(2)}px`;
      frameEl.style.height = `${frame.h.toFixed(2)}px`;

      const frameRight = frame.x + frame.w;
      const frameBottom = frame.y + frame.h;

      for (let i = 0; i < boxes.length; i++) {
        const box = boxes[i];
        const horizOverlap = Math.max(0, Math.min(frameRight, box.right) - Math.max(frame.x, box.left));
        const vertOverlap = Math.max(0, Math.min(frameBottom, box.bottom) - Math.max(frame.y, box.top));
        const overlapRatio =
          box.width > 0 && vertOverlap > box.height * 0.2 ? horizOverlap / box.width : 0;
        const sharp = Math.min(1, overlapRatio * 1.5);
        const blur = (1 - sharp) * 4.5;
        const opacity = 0.34 + sharp * 0.66;

        wordEls[i].style.filter = `blur(${blur.toFixed(2)}px)`;
        wordEls[i].style.opacity = opacity.toFixed(3);
      }

      if (
        Math.abs(dx) < 1 &&
        Math.abs(dy) < 1 &&
        Math.abs(targetW - frame.w) < 1 &&
        Math.abs(targetH - frame.h) < 1
      ) {
        holdCounterRef.current += 1;
        if (holdCounterRef.current >= HOLD_FRAMES) {
          holdCounterRef.current = 0;
          targetIndexRef.current = (targetIndexRef.current + 1) % boxes.length;
        }
      } else {
        holdCounterRef.current = 0;
      }

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (motionQuery.matches) {
        applySharpAll();
        return;
      }
      measure();
      if (!rafId && isVisible) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const onMotionChange = () => {
      if (motionQuery.matches) {
        stopLoop();
        applySharpAll();
      } else {
        frame.initialized = false;
        startLoop();
      }
    };

    const ro = new ResizeObserver(() => {
      if (!motionQuery.matches) measure();
    });
    ro.observe(stage);

    const io = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
        if (isVisible && !motionQuery.matches) {
          measure();
          if (!rafId) rafId = requestAnimationFrame(tick);
        } else {
          stopLoop();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(stage);

    motionQuery.addEventListener('change', onMotionChange);
    void document.fonts?.ready.then(() => {
      if (!disposed && !motionQuery.matches) measure();
    });

    startLoop();

    return () => {
      disposed = true;
      stopLoop();
      ro.disconnect();
      io.disconnect();
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, [sentence, words.length]);

  return (
    <section className="ix-focus-band" aria-label={sentence}>
      <div className="wrap">
        {eyebrow && (
          <p className="label ix-focus-label">
            <i /> {eyebrow}
          </p>
        )}
        <div ref={stageRef} className="ix-focus-stage">
          <div ref={frameRef} className="ix-focus-frame" aria-hidden="true" />
          <p className="ix-focus-line">
            {words.map((word, index) => (
              <Fragment key={index + '-' + word}>
                {index > 0 && ' '}
                <span
                  ref={(el) => {
                    wordRefs.current[index] = el;
                  }}
                  className="ix-focus-word"
                  onClick={() => {
                    targetIndexRef.current = index;
                    holdCounterRef.current = 0;
                  }}
                >
                  {word}
                </span>
              </Fragment>
            ))}
          </p>
        </div>
      </div>
      <noscript>
        <style>
          {'.ix-focus-word{filter:none!important;opacity:1!important}.ix-focus-frame{display:none!important}'}
        </style>
      </noscript>
    </section>
  );
}
