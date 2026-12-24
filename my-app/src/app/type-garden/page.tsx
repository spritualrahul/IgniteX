import type { Metadata } from 'next';
import TypeGarden from '@/components/studio/TypeGarden';
import { meta } from '@/components/studio/Editorial';

export const metadata: Metadata = meta(
  '/type-garden',
  'IgniteX Type Garden — Interactive Botanical Typography',
  'Type a brand name or message to grow animated serif botanical illustrations, switch palettes, and export high-resolution PNG and SVG posters.',
);

export default function TypeGardenPage() {
  return (
    <main>
      <TypeGarden initialText="IgniteX" />
    </main>
  );
}
