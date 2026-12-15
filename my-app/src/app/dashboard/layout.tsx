import React from 'react';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getSessionUser } from '@/lib/auth/session';
import CrmShell from '@/components/crm/CrmShell';
import { ToastProvider } from '@/components/crm/ToastProvider';

export const metadata: Metadata = {
  title: 'IgniteX GrowthOS — CRM & Client Acquisition',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  return (
    <ToastProvider>
      <CrmShell user={user}>{children}</CrmShell>
    </ToastProvider>
  );
}
