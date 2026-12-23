'use client';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Globe2,
  MousePointer2,
  LockKeyhole,
  Ellipsis,
  ChartNoAxesCombined,
} from 'lucide-react';
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';
import { useRef, useState } from 'react';

export type Project = {
  id: string;
  image: string;
  title: string;
  alt: string;
  clientOrDomain: string;
  industry: string;
};

export function BrowserFrame({ project, hero = false }: { project: Project; hero?: boolean }) {
  return (
    <div className="ix-browser">
      <div className="ix-address" aria-hidden="true">
        <i />
        <span>
          <LockKeyhole />
          {project.clientOrDomain}
        </span>
        <Ellipsis />
      </div>
      <div className="ix-viewport">
        <Image
          key={project.id}
          src={project.image}
          alt={project.alt}
          priority={hero}
          width={1200}
          height={610}
          sizes="(max-width:740px) 86vw, (max-width:1600px) 47vw, 760px"
        />
      </div>
    </div>
  );
}

export function Sparkline({ monthly = false }: { monthly?: boolean }) {
  return (
    <svg className="ix-spark" viewBox="0 0 200 60" fill="none" aria-hidden="true">
      <path
        d="M1 53H199 M1 31H199 M1 9H199"
        stroke="currentColor"
        strokeOpacity=".15"
        strokeDasharray="3 3"
      />
      <path
        pathLength="1"
        className="ix-trace"
        d={
          monthly
            ? 'M2 54 Q10 22 23 39 T52 34 T76 30 T104 27 T134 24 T166 14 T197 4'
            : 'M2 54C20 51 18 39 34 42S53 27 66 32S77 48 90 37S110 14 120 21S132 37 147 25S166 5 176 12S189 6 197 4'
        }
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="196" cy="4" r="4" fill="currentColor" />
    </svg>
  );
}
export default function Hero({ slides }: { slides: Project[] }) {
  const [index, set] = useState(0);
  const item = slides[index];
  const swiped = useRef(false);
  const reduced = useReducedMotion();
  const mx = useMotionValue(0),
    my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 85, damping: 22 }),
    y = useSpring(my, { stiffness: 85, damping: 22 });
  function change(delta: number) {
    set((i) => (i + delta + slides.length) % slides.length);
  }
  return (
    <section
      className="ix-sky"
      aria-label="IgniteX studio"
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.x) / r.width - 0.5) * 32);
        my.set(((e.clientY - r.y) / r.height - 0.5) * 24);
      }}
      onPointerLeave={() => {
        mx.set(0);
        my.set(0);
      }}
    >
      <Image src="/studio/meadow.webp" alt="" className="ix-meadow" fill priority sizes="100vw" />
      <div className="wrap">
        <div className="ix-lead">
          <p className="label">
            <Globe2 size={17} /> Independent digital agency
          </p>
          <h1>
            <span>
              <b>Websites &amp;</b>
            </span>{' '}
            <span>
              <b>software for</b>
            </span>{' '}
            <span>
              <b>
                <em>growing brands.</em>
              </b>
            </span>
          </h1>
          <p>
            We design online stores, build tools for your team and help customers find you through search
            and social.
          </p>
          <div className="actions">
            <Link className="action" href="/work">
              Explore our work <ArrowUpRight />
            </Link>
            <Link className="action ghost" href="/contact">
              Start a project
            </Link>
          </div>
        </div>
        <div className="ix-exhibit">
          <motion.div
            className="ix-layers"
            style={{ x, y }}
            onPointerDown={() => {
              swiped.current = false;
            }}
            onPanEnd={(_, info) => {
              if (Math.abs(info.offset.x) > 55) {
                swiped.current = true;
                change(info.offset.x < 0 ? 1 : -1);
              }
            }}
          >
            <Link
              className="screen"
              onClick={(event) => {
                if (event.detail && swiped.current) event.preventDefault();
              }}
              href={'/work/' + item.id}
              aria-label={'View ' + item.title + ' project'}
              draggable={false}
            >
              <BrowserFrame project={item} hero />
            </Link>
            <div className="ix-traffic" aria-hidden="true">
              <div>
                <ChartNoAxesCombined />
                Site visits
              </div>
              <Sparkline />
              <small>Sample data</small>
            </div>
            <div className="ix-cursor" aria-hidden="true">
              <MousePointer2 />
              IgniteX
            </div>
          </motion.div>
          <div className="controls ix-switch">
            <button aria-label="Previous project" onClick={() => change(-1)}>
              <ArrowLeft />
            </button>
            <Link href={'/work/' + item.id} aria-live="polite">
              <span key={item.id}>{item.title}</span>
              <ArrowUpRight size={15} />
            </Link>
            <button aria-label="Next project" onClick={() => change(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
