'use client';

import { useState, useRef, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Clock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  BookOpen,
} from 'lucide-react';

interface BlogPost {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  author: string;
  coverImage?: string;
  coverAlt?: string;
  readingTime: {
    text: string;
    minutes: number;
    time: number;
    words: number;
  };
}

interface BlogListClientProps {
  posts: Omit<BlogPost, 'content'>[];
}

export function BlogListClient({ posts }: BlogListClientProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const postsPerPage = 9;
  const gridRef = useRef<HTMLDivElement>(null);

  const tags = useMemo(() => {
    const allTags = posts.flatMap((post) => post.tags);
    const tagCounts: Record<string, number> = {};
    const casingMap: Record<string, string> = {};

    allTags.forEach((tag) => {
      const normalized = tag.toLowerCase().trim();
      tagCounts[normalized] = (tagCounts[normalized] || 0) + 1;
      if (!casingMap[normalized]) casingMap[normalized] = tag;
    });

    const sortedTags = Object.keys(tagCounts)
      .sort((a, b) => tagCounts[b] - tagCounts[a] || a.localeCompare(b))
      .slice(0, 12)
      .map((tagKey) => casingMap[tagKey]);

    return ['All', ...sortedTags];
  }, [posts]);

  const formatTagName = (tag: string) => {
    if (tag === 'All') return 'All Articles';
    if (tag.toLowerCase() === 'seo') return 'SEO';
    if (tag.toLowerCase() === 'ui/ux') return 'UI/UX';
    return tag
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedTag]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.description.toLowerCase().includes(q) ||
        post.tags.some((tag) => tag.toLowerCase().includes(q));

      const matchesTag =
        selectedTag === 'All' ||
        post.tags.some((tag) => tag.toLowerCase().trim() === selectedTag.toLowerCase().trim());

      return matchesSearch && matchesTag;
    });
  }, [posts, searchQuery, selectedTag]);

  const showFeatured = currentPage === 1 && selectedTag === 'All' && !searchQuery.trim() && filteredPosts.length > 0;
  const featuredPost = showFeatured ? filteredPosts[0] : null;
  const listSource = showFeatured ? filteredPosts.slice(1) : filteredPosts;

  const totalPages = Math.max(1, Math.ceil(listSource.length / postsPerPage));
  const indexOfLastPost = currentPage * postsPerPage;
  const indexOfFirstPost = indexOfLastPost - postsPerPage;
  const currentPosts = listSource.slice(indexOfFirstPost, indexOfLastPost);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    if (gridRef.current) {
      const top = gridRef.current.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 5;
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) pageNumbers.push(i);
    } else {
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, currentPage + 2);
      if (currentPage <= 3) {
        startPage = 1;
        endPage = maxVisiblePages;
      } else if (currentPage >= totalPages - 2) {
        startPage = totalPages - maxVisiblePages + 1;
        endPage = totalPages;
      }
      for (let i = startPage; i <= endPage; i++) pageNumbers.push(i);
    }
    return pageNumbers;
  };

  return (
    <div ref={gridRef} className="scroll-mt-32 space-y-10">
      {/* Search + Category Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search guides, e-commerce, SEO, schools..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200 text-slate-900 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 placeholder-slate-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => {
            const isSelected = selectedTag.toLowerCase().trim() === tag.toLowerCase().trim();
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(tag)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-red-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-red-300 hover:text-red-600'
                }`}
              >
                {formatTagName(tag)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Lead Article */}
      {featuredPost && (
        <article className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow grid grid-cols-1 lg:grid-cols-12">
          {featuredPost.coverImage && (
            <Link
              href={`/blog/${featuredPost.slug}`}
              className="lg:col-span-6 relative min-h-[260px] lg:min-h-[360px] bg-slate-100 overflow-hidden block"
            >
              <Image
                src={featuredPost.coverImage}
                alt={featuredPost.coverAlt || featuredPost.title}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                priority
              />
            </Link>
          )}
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between bg-gradient-to-br from-white via-white to-red-50/40 text-slate-950">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold uppercase tracking-wider text-red-600">Featured Guide</span>
                {featuredPost.tags[0] && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-600 font-medium">{formatTagName(featuredPost.tags[0])}</span>
                  </>
                )}
              </div>
              <Link href={`/blog/${featuredPost.slug}`} className="block mt-3">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 group-hover:text-red-600 transition-colors leading-snug">
                  {featuredPost.title}
                </h2>
              </Link>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed line-clamp-3">
                {featuredPost.description}
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {new Date(featuredPost.date).toLocaleDateString('en-IN', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {featuredPost.readingTime.text}
                </span>
              </div>
              <Link
                href={`/blog/${featuredPost.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700 transition-colors"
              >
                Read Article <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </article>
      )}

      {/* Article Cards Grid */}
      {currentPosts.length > 0 ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {currentPosts.map((post) => (
            <article
              key={post.slug}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-slate-300 hover:shadow-md transition-all duration-200 flex flex-col"
            >
              {post.coverImage && (
                <Link
                  href={`/blog/${post.slug}`}
                  className="block relative h-52 overflow-hidden bg-slate-100"
                >
                  <Image
                    src={post.coverImage}
                    alt={post.coverAlt || post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </Link>
              )}

              <div className="p-6 flex-1 flex flex-col">
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {post.tags.slice(0, 2).map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => setSelectedTag(tag)}
                      className="px-2.5 py-0.5 bg-red-50 text-red-700 text-[11px] font-semibold rounded-md hover:bg-red-100 transition-colors"
                    >
                      {formatTagName(tag)}
                    </button>
                  ))}
                </div>

                <Link href={`/blog/${post.slug}`} className="block">
                  <h2 className="text-lg font-bold text-slate-950 group-hover:text-red-600 transition-colors line-clamp-2 leading-snug">
                    {post.title}
                  </h2>
                </Link>

                <p className="mt-2.5 text-sm text-slate-600 line-clamp-3 leading-relaxed flex-1">
                  {post.description}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <span>
                      {new Date(post.date).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span>·</span>
                    <span>{post.readingTime.text}</span>
                  </div>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-slate-900 group-hover:text-red-600 transition-colors"
                  >
                    Read <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-slate-50 rounded-2xl border border-slate-200 max-w-xl mx-auto px-6">
          <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No matching articles found</h3>
          <p className="text-sm text-slate-500 mb-5">
            Try clearing your search or selecting a different topic.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedTag('All');
            }}
            className="px-5 py-2.5 bg-red-600 text-white text-xs font-semibold rounded-xl hover:bg-red-700 transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-8 border-t border-slate-200 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {getPageNumbers().map((pageNumber) => (
            <button
              type="button"
              key={pageNumber}
              onClick={() => handlePageChange(pageNumber)}
              className={`w-9 h-9 rounded-lg text-xs font-semibold transition-colors ${
                currentPage === pageNumber
                  ? 'bg-red-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-red-300 hover:text-red-600'
              }`}
            >
              {pageNumber}
            </button>
          ))}

          <button
            type="button"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
