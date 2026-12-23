'use client';

import { useEffect, useState } from 'react';
import { PrivateScreen } from '@/features/demo/Account';
import { useDemoRole } from '@/features/demo/session';
import { sprint2 } from '@/lib/integrations/sprint2-client';
import { useWorkspaceData } from './ui';
import { StreamerApp } from './StreamerApp';

export function AccountEntry({
  section,
  classic,
}: {
  section: 'profile' | 'studio';
  classic?: boolean;
}) {
  const role = useDemoRole();
  const shared = useWorkspaceData();
  const [signedIn, setSignedIn] = useState<boolean>();
  useEffect(() => {
    setSignedIn(sprint2.isSignedIn());
  }, [role]);
  if (shared && !classic) return <StreamerApp section={section} />;
  if (role === 'loading' || signedIn === undefined)
    return (
      <p className="s2 s2-loading" role="status">
        Memuat sesi demo…
      </p>
    );
  if (classic || (role !== 'guest' && !signedIn)) {
    return <PrivateScreen page={section} />;
  }
  return <StreamerApp section={section} />;
}
