'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Building2,
  Globe,
  Share2,
  Kanban,
  Briefcase,
  FileText,
  Clock,
  Calendar,
  UserCheck,
  FolderKanban,
  CheckSquare,
  Shield,
  BarChart3,
  Bell,
  Plug,
  Settings,
  Radar,
  Search,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  LogOut,
  ChevronRight as CrumbArrow,
  CheckCheck,
  ExternalLink,
} from 'lucide-react';
import type { SessionUser } from '@/lib/db/types';
import RealtimeStatusBadge from './RealtimeStatusBadge';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: string;
}

interface NavGroup {
  heading: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'OVERVIEW',
    items: [{ label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard }],
  },
  {
    heading: 'ACQUISITION',
    items: [
      { label: 'Leads', href: '/dashboard/leads', icon: Users },
      { label: 'Lead Hunter', href: '/dashboard/lead-hunter', icon: Radar },
      { label: 'Prospects', href: '/dashboard/prospects', icon: Building2 },
      { label: 'Website Enquiries', href: '/dashboard/enquiries', icon: Globe },
      { label: 'Lead Sources', href: '/dashboard/sources', icon: Share2 },
    ],
  },
  {
    heading: 'SALES',
    items: [
      { label: 'Sales Pipeline', href: '/dashboard/pipeline', icon: Kanban },
      { label: 'Deals', href: '/dashboard/deals', icon: Briefcase },
      { label: 'Proposals', href: '/dashboard/proposals', icon: FileText },
      { label: 'Follow-ups', href: '/dashboard/follow-ups', icon: Clock },
      { label: 'Calendar', href: '/dashboard/calendar', icon: Calendar },
    ],
  },
  {
    heading: 'CUSTOMERS',
    items: [
      { label: 'Clients', href: '/dashboard/clients', icon: UserCheck },
      { label: 'Projects', href: '/dashboard/projects', icon: FolderKanban },
    ],
  },
  {
    heading: 'MANAGEMENT',
    items: [
      { label: 'Tasks', href: '/dashboard/tasks', icon: CheckSquare },
      { label: 'Team', href: '/dashboard/team', icon: Shield },
      { label: 'Analytics & Reports', href: '/dashboard/analytics', icon: BarChart3 },
    ],
  },
  {
    heading: 'SYSTEM',
    items: [
      { label: 'Notifications', href: '/dashboard/notifications', icon: Bell },
      { label: 'Integrations', href: '/dashboard/integrations', icon: Plug },
      { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    ],
  },
];

interface SearchResult {
  type: string;
  id: string;
  code?: string;
  title: string;
  subtitle?: string;
  href: string;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean | number;
  created_at: string;
}

export default function CrmShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/notifications?limit=8');
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, pathname]);

  // Global keyboard shortcut Cmd/Ctrl+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/crm/search?q=${encodeURIComponent(trimmed)}`);
        const data = await res.json();
        setSearchResults(data.results || []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [searchQuery, searchOpen]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const markAllRead = async () => {
    await fetch('/api/crm/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAllRead: true }),
    });
    loadNotifications();
  };

  const breadcrumbs = pathname
    .split('/')
    .filter(Boolean)
    .map((segment, idx, arr) => {
      const href = '/' + arr.slice(0, idx + 1).join('/');
      const label = segment
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      return { label, href };
    });

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between px-3.5 border-b border-slate-200 shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-slate-900 text-white flex items-center justify-center text-xs font-bold shrink-0">
            IX
          </div>
          {(!collapsed || isMobile) && (
            <div className="truncate">
              <span className="text-sm font-semibold text-slate-900">IgniteX</span>
              <span className="ml-1 text-[11px] font-medium text-blue-600">GrowthOS</span>
            </div>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1 text-slate-500 hover:text-slate-700"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading}>
            {(!collapsed || isMobile) && (
              <p className="px-2.5 mb-1.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                {group.heading}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                        active
                          ? 'bg-blue-50 text-blue-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600' : 'text-slate-400'}`} />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom link to public site */}
      <div className="border-t border-slate-200 p-2.5 shrink-0">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          {(!collapsed || isMobile) && <span>View Public Website</span>}
        </Link>
      </div>
    </div>
  );

  // Group search results by entity type
  const groupedResults = searchResults.reduce<Record<string, SearchResult[]>>((acc, item) => {
    if (!acc[item.type]) acc[item.type] = [];
    acc[item.type].push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#f8fafc] flex text-slate-900">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-[width] duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{renderNavContent(true)}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 truncate">
              {breadcrumbs.map((crumb, i) => (
                <React.Fragment key={crumb.href}>
                  {i > 0 && <CrumbArrow className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                  {i === breadcrumbs.length - 1 ? (
                    <span className="font-medium text-slate-900 truncate">{crumb.label}</span>
                  ) : (
                    <Link href={crumb.href} className="hover:text-slate-800 truncate">
                      {crumb.label}
                    </Link>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <RealtimeStatusBadge onUnreadCount={(cnt) => setUnreadCount(cnt)} />
            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs text-slate-500 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search GrowthOS...</span>
              <kbd className="hidden md:inline-block rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                ⌘K
              </kbd>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setUserMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-lg z-40">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.id}
                          href={n.link_url || '/dashboard/notifications'}
                          onClick={() => setNotifOpen(false)}
                          className={`block px-4 py-3 hover:bg-slate-50 ${
                            !Boolean(n.is_read) ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-medium text-slate-900 truncate">{n.title}</p>
                            {!Boolean(n.is_read) && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                        </Link>
                      ))
                    )}
                  </div>
                  <div className="border-t border-slate-100 px-4 py-2.5 text-center">
                    <Link
                      href="/dashboard/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700"
                    >
                      View all notifications →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-left"
              >
                <div className="w-6 h-6 rounded-full bg-slate-900 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="hidden md:block leading-tight">
                  <p className="text-xs font-medium text-slate-900 max-w-[120px] truncate">{user.name}</p>
                  <p className="text-[10px] text-slate-500">{user.roleKey.replace('_', ' ')}</p>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white shadow-lg z-40 py-1.5">
                  <div className="px-3.5 py-2 border-b border-slate-100">
                    <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                  </div>
                  <Link
                    href="/dashboard/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="block px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50"
                  >
                    System Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      {/* Global Search Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 pt-16 px-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-center gap-2.5 border-b border-slate-200 px-4 py-3">
              <Search className="w-4 h-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search leads, prospects, clients, deals, proposals, projects, tasks..."
                className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                ESC
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-3">
              {searchQuery.trim().length < 2 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  Type at least 2 characters to search across GrowthOS.
                </p>
              ) : searching ? (
                <p className="text-xs text-slate-500 py-6 text-center">Searching...</p>
              ) : Object.keys(groupedResults).length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No matching records found.</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(groupedResults).map(([group, items]) => (
                    <div key={group}>
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {group}
                      </p>
                      <div className="space-y-0.5">
                        {items.map((item) => (
                          <Link
                            key={`${item.type}-${item.id}`}
                            href={item.href}
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-slate-50"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-slate-900 truncate">{item.title}</p>
                              {item.subtitle && (
                                <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                              )}
                            </div>
                            {item.code && (
                              <span className="text-[10px] font-mono text-slate-400 ml-2 shrink-0">
                                {item.code}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
