'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  services,
  price,
  plans,
  groups,
  ids,
  enquire,
  pricingStatus,
  exclusions,
  type Plan,
  type Group,
} from '@/data/pricing';
import { VERIFIED_CLIENT_REVIEWS } from '@/data/reviews';

export function ServiceList() {
  const [active, set] = useState<number | null>(0);
  const [preview, show] = useState(0);
  const current = services[preview];
  return (
    <div className="services">
      <div>
        {services.map((s, i) => (
          <div
            className="service"
            key={s.id}
            onMouseEnter={() => {
              if (matchMedia('(hover:hover)').matches) show(i);
            }}
          >
            <h3>
              <button
                aria-expanded={active === i}
                aria-controls={'service-' + i}
                onFocus={() => show(i)}
                onClick={() => {
                  show(i);
                  set(active === i ? null : i);
                }}
              >
                <small>{String(i + 1).padStart(2, '0')}</small>
                {s.title}
                <span>From {price(s.id)}</span>
                <Plus size={19} />
              </button>
            </h3>
            <div id={'service-' + i} className="scope" hidden={active !== i}>
              <Image width={640} height={380} src={s.image} alt="" />
              <p>{s.description}</p>
              <Link className="line" href={s.href}>
                Explore service <ArrowUpRight />
              </Link>
            </div>
          </div>
        ))}
      </div>
      <noscript>
        <style>{'.services .scope[hidden]{display:block}.service button svg{display:none}'}</style>
      </noscript>
      <aside className="preview">
        <div>
          <Image key={current.image} src={current.image} alt="" fill sizes="43vw" />
        </div>
        <p>{current.description}</p>
        <Link className="line" href={current.href}>
          {current.title} <ArrowUpRight />
        </Link>
      </aside>
    </div>
  );
}
export function PackageRow({ id }: { id: Plan }) {
  const p = plans[id];
  return (
    <article className={'package ' + (id === 'business' ? 'featured' : '')}>
      <div>
        <h3>{p.name}</h3>
        <p>{p.audience}</p>
      </div>
      <div>
        <strong>{price(id)}</strong>
        <small>{p.billing === 'once' ? 'One-time' : 'Recurring'} · onwards</small>
      </div>
      <div>
        <p>{p.scope}</p>
        <small>{p.extra}</small>
      </div>
      <Link href={enquire(id)} aria-label={'Enquire about ' + p.name} className="line">
        Enquire now <ArrowUpRight />
      </Link>
    </article>
  );
}
export function Prices({ preview = false }: { preview?: boolean }) {
  const [filter, set] = useState<Group>('web');
  return (
    <div className="prices">
      {!preview && (
        <div className="filters" role="group" aria-label="Filter packages">
          {(Object.keys(groups) as Group[]).map((k) => (
            <button key={k} aria-pressed={k === filter} onClick={() => set(k)}>
              {groups[k]}
            </button>
          ))}
        </div>
      )}
      <div className="offers">
        {(Object.keys(groups) as Group[]).map((k) =>
          preview && k !== 'web' ? null : (
            <motion.div
              key={k}
              className={k === filter ? '' : 'inactive'}
              animate={{ y: k === filter ? 0 : 6 }}
            >
              <h2 className="sr-only">{groups[k]}</h2>
              {ids
                .filter((id) => plans[id].group === k)
                .slice(0, preview ? 3 : undefined)
                .map((id) => (
                  <PackageRow key={id} id={id} />
                ))}
            </motion.div>
          ),
        )}
      </div>
      <noscript>
        <style>{'.offers .inactive{display:block}.filters{display:none}'}</style>
      </noscript>
      <p className="note">
        {pricingStatus} {exclusions}
      </p>
    </div>
  );
}
export function Reviews() {
  const [index, set] = useState(1);
  const reviews = VERIFIED_CLIENT_REVIEWS;
  const review = reviews[index];
  return (
    <section className="reviews" aria-label="Client feedback">
      <div className="wrap">
        <div aria-live="polite" key={index}>
          {review.logo && (
            <Image className="ix-review-logo" src={review.logo} width={142} height={58} alt="" />
          )}
          <blockquote>“{review.reviewBody}”</blockquote>
          <p>
            <strong>{review.author}</strong> · {review.role}
          </p>
        </div>
        <div className="controls">
          <button
            aria-label="Previous testimonial"
            onClick={() => set((index + reviews.length - 1) % reviews.length)}
          >
            <ArrowLeft />
          </button>
          <button aria-label="Next testimonial" onClick={() => set((index + 1) % reviews.length)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  );
}
