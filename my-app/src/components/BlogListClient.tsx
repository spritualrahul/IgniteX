'use client';
import { useState } from 'react';
import type { BlogPost } from '@/lib/blog';
import Link from 'next/link';
import Image from 'next/image';
type Posts = Omit<BlogPost, 'content'>[];
export function ArticleList({ posts }: { posts: Posts }) {
  return (
    <div className="articles">
      {posts.map((p) => (
        <Link key={p.slug} href={'/blog/' + p.slug}>
          {p.coverImage && (
            <Image
              src={p.coverImage}
              width={650}
              height={420}
              sizes="(max-width:740px) 90vw,30vw"
              alt={p.coverAlt || ''}
            />
          )}
          <small>
            {p.tags[0]} · {p.readingTime.text}
          </small>
          <h3>{p.title}</h3>
          <small>
            {p.author} · {p.date.slice(0, 10)}
          </small>
        </Link>
      ))}
    </div>
  );
}
export function BlogListClient({ posts }: { posts: Posts }) {
  const [query, set] = useState(''),
    [count, show] = useState(9);
  const results = posts.filter((p) =>
    (p.title + ' ' + p.tags.join(' ')).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      <div className="search">
        <input
          aria-label="Search articles and topics"
          type="search"
          placeholder="Search articles and topics"
          value={query}
          onChange={(e) => {
            set(e.target.value);
            show(9);
          }}
        />
        <p role="status">{results.length} articles</p>
      </div>
      <ArticleList posts={results.slice(0, count)} />
      {count < results.length && (
        <button className="action ghost mt-10" onClick={() => show(count + 9)}>
          More articles ↓
        </button>
      )}
    </>
  );
}
