'use client';
import { StreamerShell } from '@/features/sprint2/ui';
import { Studio } from '@/features/sprint2/Studio';
export default function Page() {
  return (
    <StreamerShell>{(data) => <Studio data={data} moderation />}</StreamerShell>
  );
}
