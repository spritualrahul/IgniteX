'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
const links = [
  ['Work', '/work'],
  ['Services', '/services'],
  ['Pricing', '/pricing'],
  ['About', '/about'],
  ['Insights', '/blog'],
];
export function Navbar() {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const scroll = () => setCompact(scrollY > 36);
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    return () => window.removeEventListener('scroll', scroll);
  }, []);
  useEffect(() => {
    dialog.current?.close();
  }, [path]);
  const items = links.map(([name, url]) => (
    <Link
      key={url}
      aria-current={path === url ? 'page' : undefined}
      href={url}
      onClick={() => dialog.current?.close()}
    >
      {name}
    </Link>
  ));
  return (
    <header className={'mast ' + ((compact ? 'compact' : '') + (path === '/' ? ' ix-home-nav' : ''))}>
      <div className="wrap">
        <Link aria-label="IgniteX Solution home" className="brand" href="/">
          Ignite<span>X</span>
        </Link>
        <nav aria-label="Main">{items}</nav>
        <Link className="talk" href="/contact">
          Let’s Talk <ArrowUpRight size={18} />
        </Link>
        <button
          className="menu"
          aria-label="Open menu"
          aria-expanded={open}
          onClick={() => {
            dialog.current?.showModal();
            setOpen(true);
          }}
        >
          <Menu />
        </button>
        <dialog aria-label="Mobile navigation" ref={dialog} onClose={() => setOpen(false)}>
          <button aria-label="Close menu" onClick={() => dialog.current?.close()}>
            <X />
          </button>
          {open && (
            <nav>
              {items.map((link, i) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.035 }}
                  key={i}
                >
                  {link}
                </motion.div>
              ))}
              <Link href="/contact" onClick={() => dialog.current?.close()}>
                Let’s Talk ↗
              </Link>
            </nav>
          )}
          <a href="mailto:contact@ignitexsolution.com">contact@ignitexsolution.com</a>
          <a href="tel:+918935860306">+91 89358 60306</a>
        </dialog>
        <noscript>
          <nav>{items}</nav>
        </noscript>
      </div>
    </header>
  );
}
