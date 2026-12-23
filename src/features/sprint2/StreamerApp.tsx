'use client';

import { StreamerShell } from './ui';
import { PayoutSettings, StreamerProfile } from './StreamerAccount';
import { Balance } from './Balance';
import { Studio } from './Studio';

export function StreamerApp({
  section,
  withdraw,
}: {
  section: 'profile' | 'payout' | 'balance' | 'studio';
  withdraw?: boolean;
}) {
  return (
    <StreamerShell>
      {(data) => {
        if (section === 'payout') return <PayoutSettings data={data} />;
        if (section === 'balance')
          return <Balance data={data} initialWithdraw={Boolean(withdraw)} />;
        if (section === 'studio') return <Studio data={data} />;
        return <StreamerProfile data={data} />;
      }}
    </StreamerShell>
  );
}
