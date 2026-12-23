'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

import {
  ArrowRight,
  ArrowUpRight,
  Plus,
  Minus,
  Heart,
  Send,
  Bookmark,
  Inbox,
  ScanText,
  UserCheck,
  ShoppingBag,
  Check,
  Search,
  RotateCcw,
} from 'lucide-react';
import { services, type Plan } from '@/data/pricing';
import { Sparkline } from './Hero';

const groups: [Plan, string][] = [
  ['starter', 'Website development'],
  ['localSeo', 'Search & SEO'],
  ['social', 'Social media'],
  ['automation', 'AI & automation'],
  ['software', 'Custom software'],
  ['store', 'E-commerce'],
];
function Workflow() {
  const [step, set] = useState(0);
  const stages = [
    [Inbox, 'Enquiry received', 'Can I book a showroom visit?'],
    [ScanText, 'Intent detected', 'Appointment request'],
    [UserCheck, 'Assigned to sales', 'Review and confirm a time'],
  ] as const;
  return (
    <div className="ix-flow" aria-live="polite">
      <small className="sr-only">Sample workflow</small>
      {stages.map(([Icon, name, detail], i) => (
        <div key={name} data-active={i <= step}>
          <Icon />
          <div>
            <strong>{name}</strong>
            <small>{i <= step ? detail : 'Waiting'}</small>
          </div>
          {i <= step && <Check />}
        </div>
      ))}
      <button onClick={() => set((step + 1) % 3)}>
        {['Analyse enquiry', 'Route to team', 'Reset example'][step]}
        {step === 2 ? <RotateCcw /> : <ArrowRight />}
      </button>
    </div>
  );
}
function Example({ id }: { id: Plan }) {
  const [n, set] = useState(0);
  switch (id) {
    case 'starter':
      return (
        <div className="ix-responsive">
          <Image
            src="/images/projects/stillwater.webp"
            width={1024}
            height={508}
            alt="Stillwater Advisory website"
          />
          <div>
            <Image src="/images/projects/stillwater.webp" width={1024} height={508} alt="" />
            <span>Stillwater Advisory</span>
          </div>
        </div>
      );
    case 'localSeo':
      return (
        <div className="ix-search" aria-live="polite">
          <div>
            <Search /> Home furnishings near me
          </div>
          <small>Organic visits · Sample data</small>
          <strong key={n}>{n ? '4,280' : '1,240'}</strong>
          <Sparkline monthly={!!n} key={'line' + n} />
          <button onClick={() => set(1 - n)}>
            {n ? 'Last 30 days' : 'Last 7 days'} <RotateCcw />
          </button>
        </div>
      );
    case 'social':
      return (
        <div className="ix-posts">
          {[2, 0, 1].map((delta) => (
            <Image
              key={delta}
              width={480}
              height={560}
              sizes="300px"
              alt={delta === 0 ? 'Lucent Wear creative' : ''}
              src={'/social/lucent-' + (((n + delta) % 9) + 1) + '.webp'}
            />
          ))}
          <button onClick={() => set((n + 1) % 9)}>
            <Heart />
            <span className="sr-only" aria-live="polite">
              Post {n + 1} of 9
            </span>
            <Send />
            Next post
            <ArrowRight />
            <Bookmark />
          </button>
        </div>
      );
    case 'automation':
      return <Workflow />;
    case 'software':
      return (
        <Link href="/work/edutrack-platform" className="ix-school">
          <Image
            width={1120}
            height={650}
            sizes="(max-width:740px) 80vw,44vw"
            src="/edutrack.webp"
            alt="EduTrack school software"
          />
          <span>
            EduTrack · Internal prototype <ArrowUpRight />
          </span>
        </Link>
      );
    case 'store':
      return (
        <div className="ix-shop">
          <Image src="/studio/runner.webp" width={550} height={550} alt="Orange and cream trainer" />
          <small>Sample storefront</small>
          <strong>Studio Runner</strong>
          <button aria-pressed={!!n} onClick={() => set(1 - n)}>
            {n ? <Check /> : <ShoppingBag />}
            {n ? 'Added · Remove' : 'Add to bag'}
          </button>
        </div>
      );
  }
}

export default function Capabilities() {
  const [active, select] = useState(0);
  return (
    <>
      <div className="ix-services">
        {groups.map(([id, title], i) => {
          const service = services.find((s) => s.id === id)!;
          const open = i === active;
          return (
            <div className="ix-option" key={id}>
              <h3>
                <button
                  aria-expanded={open}
                  aria-disabled={open}
                  aria-controls={'ix-' + id}
                  onClick={(e) => {
                    if (open) return;
                    const trigger = e.currentTarget;
                    select(i);
                    if (window.matchMedia('(max-width: 740px)').matches)
                      requestAnimationFrame(() => trigger.scrollIntoView({ block: 'start' }));
                  }}
                >
                  <small>0{i + 1}</small>
                  {title}
                  {open ? <Minus /> : <Plus />}
                </button>
              </h3>
              <div id={'ix-' + id} hidden={!open}>
                {open && (
                  <div className={'ix-canvas ix-' + id}>
                    <Example id={id} />
                  </div>
                )}
                <p>{service.description}</p>
                <Link className="line" href={service.href}>
                  Explore service <ArrowUpRight />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      <div className="ix-more">
        {services
          .filter((s) => !groups.some(([id]) => id === s.id))
          .map((s) => (
            <Link href={s.href} key={s.id}>
              {s.title} <ArrowUpRight />
            </Link>
          ))}
      </div>
    </>
  );
}
