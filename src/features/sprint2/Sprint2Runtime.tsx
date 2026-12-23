'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { playAlertChime } from '@/features/overlay-builder/audio';
import { sprint2 as sprint2Demo } from '@/lib/integrations/sprint2-client';
import { StudioCanvas, useClock } from './StudioCanvas';
import { useDemoSnapshot } from './ui';

export function Sprint2Runtime({ slug }: { slug: string }) {
  const read = useCallback(
    () => sprint2Demo.output(slug === 'demo' ? undefined : slug),
    [slug],
  );
  const { snapshot } = useDemoSnapshot(read);
  const now = useClock();
  const [openedAt, setOpenedAt] = useState<number>();
  const played = useRef<string | null>(null);
  useEffect(() => {
    setOpenedAt(Date.now());
  }, []);
  const broadcast = snapshot?.broadcast;
  const alert =
    broadcast &&
    openedAt !== undefined &&
    broadcast.startedAt >= openedAt &&
    broadcast.endsAt > now
      ? broadcast.alert
      : undefined;
  const audibleId = snapshot?.layout.widgets.some(
    (widget) => widget.id === 'alert' && widget.visible,
  )
    ? alert?.id
    : undefined;
  useEffect(() => {
    if (audibleId && played.current !== audibleId) {
      played.current = audibleId;
      playAlertChime(snapshot?.layout.alertVolume);
    }
  }, [audibleId, snapshot?.layout.alertVolume]);
  if (!snapshot) return null;
  const media =
    snapshot.media && (snapshot.media.endsAt ?? 0) > now
      ? snapshot.media
      : undefined;
  return (
    <div className="s2 s2-runtime">
      <StudioCanvas
        {...snapshot}
        now={now}
        alert={alert}
        media={media}
        alertDuration={
          broadcast ? broadcast.endsAt - broadcast.startedAt : undefined
        }
        output
      />
    </div>
  );
}
