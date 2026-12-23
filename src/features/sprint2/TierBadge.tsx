'use client';

import { useState } from 'react';
import { Info } from 'lucide-react';
import { tierFor, tiers } from '@/lib/integrations/tiers';
import { Modal, rupiah } from './ui';

const number = (value: number) => value.toLocaleString('id-ID');

export function Emblem({ index }: { index: number }) {
  return (
    <span
      className="ck-emblem"
      style={{
        background: 'url(/ck/tier-' + index + '.png) center/contain no-repeat',
      }}
    ></span>
  );
}

export function TierBadge({
  amount,
  hidden,
}: {
  amount: number;
  hidden: boolean;
}) {
  const [open, setOpen] = useState(false);
  const { level, index, current, next, progress } = tierFor(amount);

  const remaining = next
    ? number(next.min - level) +
      ' level lagi ke ' +
      next.name +
      ' · ' +
      rupiah(next.amount - amount) +
      ' lagi'
    : 'MAX LEVEL · GOAT';
  return (
    <>
      <button
        type="button"
        className="ck-tier"
        style={{
          background: current.color,
          color: next ? '#302b24' : '#ffd05a',
        }}
        aria-haspopup="dialog"
        aria-label={current.name + ', level ' + level + '. Lihat semua tier'}
        onClick={() => setOpen(true)}
      >
        <Emblem index={index} /> Lv. {level}
        <Info size={13} aria-hidden />
        <span role="tooltip">
          <Emblem index={index} />
          {current.name} · Lv. {level}
          <br />
          {rupiah(amount)}
          <br />
          {remaining}
        </span>
      </button>
      {open && (
        <Modal title="Tier pendukung" onClose={() => setOpen(false)}>
          <div className="ck-tiers">
            <div
              className="ck-tier-head"
              style={{
                background: current.color,
                color: next ? '#302b24' : '#ffd05a',
              }}
            >
              <Emblem index={index} />
              <div>
                <strong>Level {number(level)}</strong>
                {current.name}
              </div>
              <progress aria-label={remaining} value={progress} max={1} />
              <b>{remaining}</b>
            </div>
            <h3>Semua tier</h3>
            <p>
              Level mengikuti{' '}
              {hidden
                ? 'transaksi anonim ini'
                : 'total dukungan publik yang berhasil untuk kreator ini'}{' '}
              sampai level 100.{' '}
              {hidden && 'Setiap transaksi anonim dihitung terpisah.'}
            </p>
            <ol>
              {tiers.map((tier, i) => {
                const upper = tiers[i + 1];
                return (
                  <li
                    key={tier.name}
                    aria-current={i === index ? 'step' : undefined}
                  >
                    <Emblem index={i} />
                    <div>
                      <strong>{tier.name}</strong>Lv. {number(tier.min)}
                      {upper ? ' – ' + number(upper.min - 1) : ''}
                      <small>
                        {rupiah(tier.amount)}
                        {upper ? ' – ' + rupiah(upper.amount - 1) : '+'}
                      </small>
                    </div>
                    <b>
                      {i < index
                        ? '✓ Tercapai'
                        : i === index
                          ? 'Sekarang'
                          : number(tier.min - level) + ' level lagi'}
                    </b>
                  </li>
                );
              })}
            </ol>
          </div>
        </Modal>
      )}
    </>
  );
}
