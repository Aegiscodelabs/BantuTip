'use client';
import { Modal } from './ui';
import {
  arrange,
  conflicts,
  enableWidget,
  snapPosition,
} from '@/lib/integrations/placement';
import { useLayoutHistory } from './useLayoutHistory';
import { widgetSize } from '@/lib/integrations/widgetSize';
import { ClipPlayer } from './ClipPlayer';

import { Fragment, useState } from 'react';
import Link from '@/components/ui/RouteLink';
import {
  Timer,
  ChartPie,
  Swords,
  Disc,
  Zap,
  Captions,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  Clapperboard,
  Eye,
  EyeOff,
  ExternalLink,
  Layers,
  LayoutGrid,
  QrCode,
  Shield,
  Target,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  blankActivity,
  anonymousName,
  widgetNames,
  type AlertItem,
  type MediaStatus,
  type StreamerSnapshot,
  type Widget,
  type WidgetId,
} from '@/lib/integrations/sprint2';
import { sprint2 as sprint2Demo } from '@/lib/integrations/sprint2-client';
import { playAlertChime } from '@/features/overlay-builder/audio';
import { CopyButton, ErrorNote, originUrl, useAction } from './ui';
import { StudioCanvas, useClock } from './StudioCanvas';
import { AlertCard } from './Support';
import { limit, StudioInspector } from './StudioInspector';

const mediaLabels: Record<MediaStatus, string> = {
  pending: 'Menunggu tinjauan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  playing: 'Diputar',
  finished: 'Selesai',
};

const widgets = {
  timer: {
    icon: Timer,
    accent: 'mint',
    description: 'Tambah 30 detik per Rp10.000.',
  },
  poll: {
    icon: ChartPie,
    accent: 'iris',
    description: 'Awali pesan dengan A atau B.',
  },
  wheel: { icon: Disc, accent: 'rose', description: 'Dipicu mulai Rp25.000.' },
  combo: { icon: Zap, accent: 'amber', description: 'Dukungan dalam 5 detik.' },
  ticker: { icon: Captions, accent: 'mint', description: 'Pesan berjalan.' },
  boss: {
    icon: Swords,
    accent: 'rose',
    description: 'Setiap Rp1.000 mengurangi satu HP.',
  },
  alert: {
    icon: Bell,
    accent: 'mint',
    description: 'Notifikasi masuk dengan animasi dan suara.',
  },
  goal: {
    icon: Target,
    accent: 'iris',
    description: 'Pantau kemajuan menuju target siaran.',
  },
  leaderboard: {
    icon: Trophy,
    accent: 'amber',
    description: 'Tiga pendukung teratas di layar.',
  },
  qr: {
    icon: QrCode,
    accent: 'mint',
    description: 'Buka halaman dukungan dari kamera ponsel.',
  },
  media: {
    icon: Clapperboard,
    accent: 'rose',
    description: 'Tayangkan klip yang lolos moderasi.',
  },
} satisfies Record<
  WidgetId,
  { icon: typeof Bell; accent: string; description: string }
>;

export function Studio({
  data,
  moderation = false,
}: {
  data: StreamerSnapshot;
  moderation?: boolean;
}) {
  const history = useLayoutHistory(data.layout);
  const { current: changes, change: setDraft } = history;
  const [sheet, setSheet] = useState(false);
  const [snap, setSnap] = useState(true);
  const collisions = conflicts(changes.widgets);
  function inspect(id: WidgetId) {
    setClean(false);
    setSelected(id);
    if (window.matchMedia('(max-width:740px)').matches) {
      showLibrary(false);
      setSheet(true);
    }
  }
  const draft = {
    ...data.layout,
    widgets: changes.widgets,
    target: changes.target,
    alertSeconds: changes.alertSeconds,
    mediaEnabled: changes.mediaEnabled,
    hideAmount: changes.hideAmount,
    period: changes.period,
    mediaVolume: changes.mediaVolume,
    mediaSeconds: changes.mediaSeconds,
    alertVolume: changes.alertVolume,
  };
  const [mobileLibrary, showLibrary] = useState(false);
  const [clean, setClean] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [sampleAudio, setSampleAudio] = useState(false);
  const [selected, setSelected] = useState<WidgetId>(
    moderation ? 'media' : 'alert',
  );
  const [library, setLibrary] = useState<'widgets' | 'layers'>('widgets');
  const [background, setBackground] = useState<
    'checker' | 'dark' | 'room' | 'game' | 'light'
  >('game');
  const [safeArea, setSafeArea] = useState(false);
  const [muted, setMuted] = useState(false);
  const [test, setTest] = useState<{
    alert: AlertItem;
    endsAt: number;
    duration: number;
  }>();
  const [testName, setTestName] = useState(anonymousName);
  const [testMessage, setTestMessage] = useState('Semangat siarannya, Raka!');
  const [saved, setSaved] = useState(false);
  const action = useAction();
  const now = useClock();
  const index = draft.widgets.findIndex((widget) => widget.id === selected);
  const widget = draft.widgets[index];
  const [trial, tryWidget] = useState<{ id: WidgetId; until: number }>();
  const sample =
    trial && trial.until > now && trial.id === selected && !clean
      ? trial
      : undefined;
  const sampleLayout = sample
    ? {
        ...draft,
        widgets: enableWidget(
          draft.widgets.map((w) =>
            w.id === sample.id ? { ...w, visible: true } : w,
          ),
          sample.id,
        ),
        activity: {
          ...blankActivity,
          ...data.layout.activity,
          ...(sample.id === 'poll' ? { a: 6, b: 4 } : {}),
          ...(sample.id === 'boss' ? { damage: 350 } : {}),
          ...(sample.id === 'combo' ? { streak: 5, last: now } : {}),
          ...(sample.id === 'wheel'
            ? { turns: sample.until, spin: sample.until % 8 }
            : {}),
        },
        ...(sample.id === 'timer' ? { until: sample.until + 180000 } : {}),
      }
    : draft;
  const firstAlert = data.alerts[0];
  const liveAlert =
    data.broadcast && data.broadcast.endsAt > now
      ? data.broadcast.alert
      : undefined;
  const testAlert = test && test.endsAt > now ? test.alert : undefined;
  const activeMedia = data.media.find(
    (item) => item.status === 'playing' && (item.endsAt ?? 0) > now,
  );
  const sourcePath = '/overlay/demo?mode=sprint2';
  const source = originUrl(sourcePath);
  const dirty = (
    [
      'widgets',
      'mediaEnabled',
      'target',
      'alertSeconds',
      'hideAmount',
      'period',
      'mediaVolume',
      'mediaSeconds',
      'alertVolume',
    ] as const
  ).some(
    (key) => JSON.stringify(draft[key]) !== JSON.stringify(data.layout[key]),
  );
  const groups: Record<string, string> = {
    alert: 'Utama',
    timer: 'Interaktif',
    leaderboard: 'Peringkat & media',
  };
  const list =
    library === 'layers'
      ? draft.widgets
      : [
          'alert',
          'goal',
          'qr',
          'ticker',
          'timer',
          'poll',
          'boss',
          'wheel',
          'combo',
          'leaderboard',
          'media',
        ].flatMap((id) => draft.widgets.filter((w) => w.id === id));
  const demoAlert: AlertItem = {
    id: 'TEST-PREVIEW',
    name: testName.trim().slice(0, 48) || anonymousName,
    amount: 100_000,
    hidden: true,
    message: testMessage.trim().slice(0, 160),
  };

  function runTest() {
    tryWidget(undefined);
    const duration = draft.alertSeconds * 1000;
    setTest({
      alert: { ...demoAlert, id: `TEST-${crypto.randomUUID()}` },
      endsAt: Date.now() + duration,
      duration,
    });
    if (!muted) playAlertChime(draft.alertVolume);
  }

  function edit(id: WidgetId, patch: Partial<Widget>) {
    const dragging = history.gesture.current;
    setDraft((layout) => {
      const widgets = layout.widgets.map((old) => {
        if (old.id !== id) return old;
        if (
          old.locked &&
          ('x' in patch ||
            'y' in patch ||
            'width' in patch ||
            'height' in patch)
        )
          return old;
        const next = widgetSize({ ...widgetSize(old), ...patch });
        if (snap && dragging && 'x' in patch)
          Object.assign(next, snapPosition(next, layout.widgets));
        next.width = limit(next.width, 200, 1920);
        next.height = limit(next.height, 90, 1080);
        next.x = limit(next.x, 0, 1920 - next.width);
        next.y = limit(next.y, 0, 1080 - next.height);
        return next;
      });
      return {
        ...layout,
        widgets: patch.visible ? enableWidget(widgets, id) : widgets,
      };
    });
  }

  function move(direction: number) {
    setDraft((layout) => {
      const widgets = [...layout.widgets];
      const from = widgets.findIndex((entry) => entry.id === selected);
      const to = from + direction;
      if (to < 0 || to >= widgets.length) return layout;
      [widgets[from], widgets[to]] = [widgets[to], widgets[from]];
      return { ...layout, widgets };
    });
  }

  const libraryPanel = (
    <section
      className="s2-obs-panel s2-stack s2-obs-library"
      aria-label="Pustaka dan lapisan widget"
    >
      <div className="s2-obs-segment">
        <button
          className="s2-button"
          aria-pressed={library === 'widgets'}
          onClick={() => setLibrary('widgets')}
        >
          <LayoutGrid size={16} aria-hidden="true" />
          Pustaka
        </button>
        <button
          className="s2-button"
          aria-pressed={library === 'layers'}
          onClick={() => setLibrary('layers')}
        >
          <Layers size={16} aria-hidden="true" />
          Lapisan
        </button>
      </div>
      <Link className="s2-button" href="/app/streamer/subathon">
        Konsol Subathon ↗
      </Link>
      <div className="s2-obs-section-title">
        <h2>{library === 'widgets' ? 'Widget siaran' : 'Urutan lapisan'}</h2>
        <small>
          {draft.widgets.filter((entry) => entry.visible).length} aktif
        </small>
      </div>
      <div className="s2-obs-widget-list">
        {list.map((entry) => {
          const { icon: Icon, accent, description } = widgets[entry.id];
          return (
            <Fragment key={entry.id}>
              {library === 'widgets' && groups[entry.id] && (
                <b className="ck-group">{groups[entry.id]}</b>
              )}
              <div
                className="s2-obs-widget"
                data-accent={accent}
                data-selected={selected === entry.id}
              >
                <button
                  type="button"
                  className="s2-obs-widget-select"
                  aria-pressed={selected === entry.id}
                  onClick={() => inspect(entry.id)}
                >
                  <span className="s2-obs-widget-icon">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <span>
                    <strong>{widgetNames[entry.id]}</strong>
                    {library === 'widgets' && <small>{description}</small>}
                  </span>
                </button>
                <button
                  type="button"
                  className="s2-obs-eye"
                  aria-label={`Visibilitas ${widgetNames[entry.id]}`}
                  title={
                    entry.visible ? 'Sembunyikan widget' : 'Tampilkan widget'
                  }
                  aria-pressed={entry.visible}
                  onClick={() => edit(entry.id, { visible: !entry.visible })}
                >
                  {entry.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </div>
            </Fragment>
          );
        })}
      </div>
      {library === 'layers' && (
        <div className="s2-obs-segment">
          <button
            className="s2-button"
            disabled={index === 0}
            onClick={() => move(-1)}
          >
            <ArrowUp size={16} aria-hidden="true" />
            Naikkan
          </button>
          <button
            className="s2-button"
            disabled={index === draft.widgets.length - 1}
            onClick={() => move(1)}
          >
            <ArrowDown size={16} aria-hidden="true" />
            Turunkan
          </button>
        </div>
      )}
    </section>
  );
  const inspector = (
    <StudioInspector
      moderation={moderation}
      widget={widgetSize(widget)}
      layout={draft}
      update={(patch) => edit(selected, patch)}
      updateLayout={(patch) =>
        setDraft((current) => ({ ...current, ...patch }))
      }
      testName={testName}
      testMessage={testMessage}
      setTestName={setTestName}
      setTestMessage={setTestMessage}
      simulate={() => {
        setSheet(false);
        setClean(false);
        tryWidget({ id: selected, until: Date.now() + 6000 });
      }}
      test={() => {
        setSheet(false);
        runTest();
      }}
    />
  );
  return (
    <div className="s2-obs s2-stack" data-moderation={moderation}>
      <header className="s2-obs-header">
        <div>
          <Link className="s2-obs-back" href="/app/profile">
            <ArrowLeft size={16} aria-hidden="true" /> Dashboard
          </Link>
          <h1>{moderation ? 'Media Share' : 'Studio OBS'}</h1>
          {moderation && (
            <Link href="/app/streamer/obs">Kembali ke Studio</Link>
          )}
        </div>
        <div className="s2-obs-tools">
          <button
            type="button"
            className="s2-button s2-obs-icon-button"
            aria-label="Bisukan suara uji"
            aria-pressed={muted}
            title={muted ? 'Aktifkan suara uji' : 'Bisukan suara uji'}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeX size={19} /> : <Volume2 size={19} />}
          </button>
          <button
            className="s2-button"
            disabled={action.busy || !dirty}
            onClick={() =>
              void action.run(async () => {
                await sprint2Demo.saveLayout(draft);
                setSaved(true);
              })
            }
          >
            {action.busy && dirty ? 'Menyimpan…' : 'Simpan layout'}
          </button>
          <a
            className="s2-button"
            href={sourcePath}
            target="_blank"
            rel="noopener"
          >
            <ExternalLink size={16} aria-hidden="true" />
            Buka output OBS
          </a>
          <button className="s2-button s2-primary" onClick={runTest}>
            <Bell size={17} aria-hidden="true" />
            Uji Alert
          </button>
        </div>
      </header>
      {saved && !dirty && <small role="status">Layout tersimpan.</small>}
      <ErrorNote message={action.error} />
      <div className="s2-obs-workbench" data-library={mobileLibrary}>
        {!mobileLibrary && libraryPanel}
        <section className="s2-obs-panel s2-stack s2-obs-stage-panel">
          <div className="s2-obs-section-title">
            <h2>Pratinjau</h2>
            <small>1920 × 1080</small>
          </div>
          {!moderation && (
            <div className="ck-edit-tools">
              <button
                type="button"
                disabled={!history.past.length}
                onClick={history.undo}
              >
                ↶ Urungkan
              </button>
              <button
                type="button"
                disabled={!history.future.length}
                onClick={history.redo}
              >
                ↷ Ulangi
              </button>
              <button
                type="button"
                aria-pressed={snap}
                onClick={() => setSnap(!snap)}
              >
                Magnet
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((l) => ({ ...l, widgets: arrange(l.widgets) }))
                }
              >
                Rapikan layout
              </button>
            </div>
          )}
          {collisions.length > 0 && (
            <div role="status" className="ck-end">
              Bertumpuk ·{' '}
              {collisions
                .map(([a, b]) => widgetNames[a] + ' + ' + widgetNames[b])
                .join(', ')}
              . Gunakan Rapikan layout atau pindahkan manual.
            </div>
          )}
          <div className="s2-obs-stage-tools">
            <div className="s2-obs-segment" aria-label="Latar pratinjau">
              {(
                [
                  ['game', 'Gameplay'],
                  ['light', 'Terang'],
                  ['checker', 'Transparan'],
                  ['dark', 'Gelap'],
                  ['room', 'Ruang kreatif'],
                ] as const
              ).map(([value, label]) => (
                <button
                  className="s2-button"
                  type="button"
                  key={value}
                  aria-pressed={background === value}
                  onClick={() => setBackground(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="s2-button"
              aria-pressed={safeArea}
              onClick={() => setSafeArea(!safeArea)}
            >
              <Shield size={16} aria-hidden="true" />
              Garis aman
            </button>
          </div>
          {selected === 'media' && !activeMedia && !clean && (
            <div className="ck-format">
              <button
                className="s2-button"
                aria-pressed={!sampleAudio}
                onClick={() => setSampleAudio(false)}
              >
                Video 16:9
              </button>
              <button
                className="s2-button"
                aria-pressed={sampleAudio}
                onClick={() => setSampleAudio(true)}
              >
                Audio SoundCloud
              </button>
              <small>
                Contoh tampilan di kanvas. Aktifkan widget dan simpan untuk
                menayangkan kiriman yang disetujui.
              </small>
            </div>
          )}
          <div
            className={expanded ? 'ck-enlarged' : 'ck-preview'}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setExpanded(false);
            }}
          >
            <StudioCanvas
              clean={clean}
              layout={sample ? sampleLayout : draft}
              total={
                sample?.id === 'goal'
                  ? Math.round(draft.target * 0.8)
                  : data.total
              }
              recent={data.recent}
              ranks={data.periods?.[draft.period ?? 'all'] ?? data.ranks}
              profile={data.profile}
              sampleAudio={sampleAudio}
              selected={clean ? undefined : selected}
              gesture={history.gesture}
              edit={moderation || clean ? undefined : edit}
              select={moderation ? undefined : setSelected}
              now={now}
              media={activeMedia}
              alert={testAlert ?? liveAlert}
              testing={Boolean(testAlert)}
              background={background}
              safeArea={safeArea && !clean}
              alertDuration={
                testAlert
                  ? test?.duration
                  : data.broadcast
                    ? data.broadcast.endsAt - data.broadcast.startedAt
                    : undefined
              }
            />
            <div className="ck-preview-controls">
              <button
                className="s2-button"
                aria-pressed={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? 'Tutup pratinjau' : 'Perbesar'}
              </button>
              {!moderation && (
                <button
                  className="s2-button"
                  aria-pressed={clean}
                  onClick={() => setClean(!clean)}
                >
                  Mode siaran
                </button>
              )}
              {!moderation && (
                <button
                  className={
                    expanded
                      ? 's2-button s2-primary'
                      : 's2-button s2-primary ck-test-small'
                  }
                  onClick={runTest}
                >
                  Uji alert
                </button>
              )}
            </div>
          </div>
          <small>
            {sample
              ? 'Simulasi ' + widgetNames[sample.id] + ' · hanya di pratinjau'
              : testAlert
                ? 'Alert uji sedang diputar di kanvas.'
                : moderation
                  ? 'Periksa kiriman sebelum menayangkannya.'
                  : clean
                    ? 'Mode siaran mengikuti widget aktif di draf. Simpan untuk memperbarui output.'
                    : selected === 'media' &&
                        !data.media.some((m) => m.status === 'playing')
                      ? 'Contoh Media Share · hanya di pratinjau.'
                      : 'Geser widget untuk menempatkannya. Tarik sudut untuk mengubah ukuran.'}
          </small>
          {!moderation && (
            <div className="ck-active-list">
              <div className="ck-summary">
                <h2>Widget aktif</h2>
                <button
                  className="s2-button"
                  onClick={() => showLibrary(!mobileLibrary)}
                >
                  {mobileLibrary ? 'Tutup pustaka' : 'Semua widget'}
                </button>
              </div>
              {draft.widgets
                .filter((w) => w.visible)
                .map((w) => (
                  <button
                    key={w.id}
                    className="s2-button"
                    aria-pressed={selected === w.id}
                    onClick={() => inspect(w.id)}
                  >
                    {widgetNames[w.id]} ↗
                  </button>
                ))}
            </div>
          )}
          <div className="s2-obs-source">
            <div>
              <strong>Antrean Media Share</strong>
              <small>
                {data.media.filter((item) => item.status === 'pending').length}{' '}
                menunggu
              </small>
            </div>
            <Link
              href={moderation || dirty ? '#moderasi' : '/app/streamer/media'}
              className="s2-button"
            >
              Moderasi ↗
            </Link>
          </div>
          <div className="s2-obs-source ck-source-link">
            <div>
              <strong>Browser Source</strong>
              <p className="s2-address">{source}</p>
            </div>
            <CopyButton value={source}>Salin URL</CopyButton>
          </div>
        </section>
        {!moderation && !sheet && (
          <div className="ck-desk-inspector">{inspector}</div>
        )}
        {mobileLibrary && (
          <Modal title="Semua widget" onClose={() => showLibrary(false)}>
            {libraryPanel}
          </Modal>
        )}
        {sheet && (
          <Modal title="Pengaturan widget" onClose={() => setSheet(false)}>
            {inspector}
            <button
              className="s2-button s2-primary"
              onClick={() => setSheet(false)}
            >
              Kembali ke kanvas
            </button>
          </Modal>
        )}
      </div>
      <div className="s2-grid s2-equal">
        <section className="s2-obs-panel s2-stack">
          <h2>Antrean alert</h2>
          <p>{data.alerts.length} menunggu · pembayaran berhasil</p>
          {firstAlert ? (
            <>
              <AlertCard donation={firstAlert} />
              <small>
                {firstAlert.id} · durasi {data.layout.alertSeconds} detik
              </small>
              <button
                className="s2-button s2-primary"
                disabled={action.busy || Boolean(liveAlert)}
                onClick={() =>
                  void action.run(() => sprint2Demo.alert(firstAlert.id, true))
                }
              >
                Tampilkan sekarang
              </button>
              <button
                className="s2-button"
                disabled={action.busy}
                onClick={() =>
                  void action.run(() => sprint2Demo.alert(firstAlert.id, false))
                }
              >
                Lewati alert
              </button>
            </>
          ) : (
            <p>Alert dari dukungan berhasil akan muncul di sini.</p>
          )}
          {liveAlert && (
            <p className="s2-success" role="status">
              Alert {liveAlert.name} sedang tampil.
            </p>
          )}
        </section>
        <section className="s2-obs-panel s2-stack" id="moderasi">
          <h2>Antrean Media Share</h2>
          {moderation && inspector}
          {!data.layout.widgets.some((w) => w.id === 'media' && w.visible) && (
            <p>
              Tampilkan widget Media Share dan simpan layout sebelum memutar
              klip.
            </p>
          )}
          {!data.media.length && (
            <p>Klip dari dukungan berhasil akan muncul untuk ditinjau.</p>
          )}
          {[...data.media]
            .sort(
              (a, b) =>
                Number(['finished', 'rejected'].includes(a.status)) -
                Number(['finished', 'rejected'].includes(b.status)),
            )
            .map((item) => {
              const status =
                item.status === 'playing' && item.id !== activeMedia?.id
                  ? 'finished'
                  : item.status;
              return (
                <article className="s2-media-item s2-stack" key={item.id}>
                  <small className="s2-step-text">{mediaLabels[status]}</small>
                  <h3>
                    {item.clipUrl ? 'Media Share' : 'Demo highlight'} ·{' '}
                    {(item.durationMs ??
                      (data.layout.mediaSeconds ?? 20) * 1000) / 1000}{' '}
                    detik
                  </h3>
                  {item.clipUrl && status !== 'playing' && (
                    <ClipPlayer
                      url={item.clipUrl}
                      seconds={draft.mediaSeconds}
                      sender={item.name}
                    />
                  )}
                  <p>
                    Dari {item.name} · {item.id}
                  </p>
                  {status === 'pending' && (
                    <div className="s2-actions">
                      <button
                        className="s2-button s2-primary"
                        disabled={action.busy}
                        onClick={() =>
                          void action.run(() =>
                            sprint2Demo.media(item.id, 'approve'),
                          )
                        }
                      >
                        Setujui
                      </button>
                      <button
                        className="s2-button"
                        disabled={action.busy}
                        onClick={() =>
                          void action.run(() =>
                            sprint2Demo.media(item.id, 'reject'),
                          )
                        }
                      >
                        Tolak
                      </button>
                    </div>
                  )}
                  {status === 'approved' && (
                    <button
                      className="s2-button s2-primary"
                      disabled={
                        action.busy ||
                        Boolean(activeMedia) ||
                        !data.layout.widgets.some(
                          (w) => w.id === 'media' && w.visible,
                        ) ||
                        !data.layout.mediaEnabled
                      }
                      onClick={() =>
                        void action.run(() =>
                          sprint2Demo.media(item.id, 'play'),
                        )
                      }
                    >
                      Putar di stream
                    </button>
                  )}
                  {status === 'playing' && (
                    <button
                      className="s2-button"
                      disabled={action.busy}
                      onClick={() =>
                        void action.run(() =>
                          sprint2Demo.media(item.id, 'stop'),
                        )
                      }
                    >
                      Hentikan
                    </button>
                  )}
                  {status === 'pending' && (
                    <small>Klip dapat diputar setelah disetujui.</small>
                  )}
                </article>
              );
            })}
        </section>
      </div>
    </div>
  );
}
