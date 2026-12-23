'use client';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
export default function Effects() {
  const path = usePathname();
  useEffect(() => {
    let disposed = false;
    let clean: undefined | (() => void);
    async function setup() {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (disposed) return;
      gsap.registerPlugin(ScrollTrigger);
      const media = gsap.matchMedia();
      media.add('(prefers-reduced-motion: no-preference)', () => {
        const statement = document.querySelector('.statement');
        if (statement)
          gsap.fromTo(
            '.statement span',
            { color: '#666e80' },
            {
              color: (_i: number, el: HTMLElement) =>
                el.dataset.accent === 'true' ? '#2350e8' : '#101114',
              stagger: 0.1,
              scrollTrigger: { trigger: statement, start: 'top 90%', end: 'bottom 55%', scrub: 0.35 },
            },
          );
        gsap.utils
          .toArray<HTMLElement>('[data-reveal],.landing h2.display,.landing .articles > a')
          .forEach((el) => {
            if (el.getBoundingClientRect().top < innerHeight) return;
            gsap.from(el, {
              clipPath: 'inset(0 0 38% 0)',
              y: 18,
              duration: 0.8,
              ease: 'power3.out',
              scrollTrigger: { trigger: el, start: 'top 97%', once: true },
            });
          });
        gsap.utils.toArray<HTMLElement>('.wordmark').forEach((el) =>
          gsap.from(el, {
            xPercent: -3,
            yPercent: 16,
            opacity: 0.45,
            scrollTrigger: { trigger: el, scrub: true, start: 'top bottom', end: 'bottom bottom' },
          }),
        );
      });

      media.add('(min-width: 741px) and (prefers-reduced-motion: no-preference)', () => {
        const intro = document.querySelector('.ix-intro');
        if (!intro) return;
        gsap.to(intro, {
          backgroundColor: '#e7edff',
          scrollTrigger: { trigger: intro, start: 'top bottom', end: 'bottom center', scrub: true },
        });
        gsap.utils.toArray<HTMLElement>('[data-zoom],.ix-flight>img,.ix-meadow').forEach((el) => {
          gsap.fromTo(
            el,
            { scale: el.matches('.ix-meadow') ? 1 : 1.09 },
            {
              scale: el.matches('.ix-meadow') ? 1.09 : 1,
              ease: 'none',
              scrollTrigger: {
                trigger: el.parentElement,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.5,
              },
            },
          );
        });
        const controller = new AbortController();
        document.querySelectorAll<HTMLElement>('.landing .action').forEach((button) => {
          button.addEventListener(
            'pointermove',
            (e) => {
              if (e.pointerType !== 'mouse') return;
              const r = button.getBoundingClientRect();
              button.style.translate =
                (e.clientX - r.x - r.width / 2) * 0.095 +
                'px ' +
                (e.clientY - r.y - r.height / 2) * 0.18 +
                'px';
            },
            { signal: controller.signal },
          );
          button.addEventListener('pointerleave', () => button.style.removeProperty('translate'), {
            signal: controller.signal,
          });
        });
        return () => {
          controller.abort();
          document
            .querySelectorAll<HTMLElement>('.landing .action')
            .forEach((b) => b.style.removeProperty('translate'));
        };
      });
      clean = () => media.revert();
    }
    const timer = setTimeout(() => {
      if (document.querySelector('.statement,[data-reveal],.wordmark'))
        void setup().catch(() => {
          /* Content remains visible without motion. */
        });
    }, 650);
    function track(event: MouseEvent) {
      const a = (event.target as Element).closest('a');
      if (!a || !window.dataLayer) return;
      try {
        if (localStorage.getItem('ignitex_cookie_consent') !== 'accepted') return;
      } catch {
        return;
      }
      const method = a.href.startsWith('tel:')
        ? 'phone'
        : a.href.startsWith('mailto:')
          ? 'email'
          : a.hostname === 'wa.me'
            ? 'whatsapp'
            : a.pathname === '/contact'
              ? 'enquiry'
              : '';
      if (method) window.dataLayer?.push({ event: 'contact_click', method });
    }
    document.addEventListener('click', track);
    return () => {
      disposed = true;
      clearTimeout(timer);
      clean?.();
      document.removeEventListener('click', track);
    };
  }, [path]);
  return null;
}
