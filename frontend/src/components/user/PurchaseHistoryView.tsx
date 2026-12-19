import React from 'react';
import {
  CalendarDays,
  CircleX,
  Clock3,
  Disc3,
  Trophy,
} from 'lucide-react';
import type { UserPurchase } from '../../context/spinnerTypes';
import { getColorHex } from '../../utils/colorHex';
import { formatDateTime, formatInr } from '../../utils/purchases';
import { formatSpinnerSchedule } from '../../utils/spinnerSchedule';
import { PurchaseStatusBadge } from './PurchaseStatusBadge';

interface PurchaseHistoryViewProps {
  purchases: UserPurchase[];
}

export const PurchaseHistoryView: React.FC<PurchaseHistoryViewProps> = ({
  purchases,
}) => {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {purchases.map((purchase) => {
        const winningHex = getColorHex(purchase.winningColor);

        return (
          <article
            key={purchase.id}
            className={`customer-card flex flex-col overflow-hidden ${
              purchase.isWinner ? 'customer-card--winner' : ''
            }`}
          >
            <header className="flex flex-wrap items-start justify-between gap-3 border-b border-white/[0.07] p-5 sm:p-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] font-bold text-[#d8d2e7]">
                    {purchase.reference}
                  </span>
                  <PurchaseStatusBadge status={purchase.status} />
                </div>

                <h3 className="mt-3 flex items-center gap-2.5 text-lg font-black tracking-tight text-white">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-violet-300"
                  >
                    <Disc3 className="h-4 w-4" />
                  </span>
                  <span className="truncate">
                    {purchase.spinner?.spinnerName ?? 'Spinner'}
                  </span>
                </h3>

                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#9690ab]">
                  <CalendarDays
                    className="h-3.5 w-3.5 shrink-0 text-violet-300"
                    aria-hidden="true"
                  />
                  {formatDateTime(purchase.createdAt)}
                </p>
              </div>

              {purchase.isWinner ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-300/10 px-3 py-1.5 text-[11px] font-black text-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  Winner
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.035] px-3 py-1.5 text-[11px] font-bold text-[#aaa3c0]">
                  <CircleX className="h-3.5 w-3.5" aria-hidden="true" />
                  No win
                </span>
              )}
            </header>

            <div className="flex flex-1 flex-col gap-4 p-5 sm:p-6">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#948daa]">
                  Selected colours
                </p>
                <ul className="mt-2.5 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                  {purchase.selections.map((selection) => (
                    <li
                      key={selection.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-xs text-[#d6d0e4]">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                          style={{
                            backgroundColor: selection.colorHex ?? '#9CA3AF',
                          }}
                        />
                        <span className="truncate">
                          {selection.colorName ??
                            `Colour ${selection.colorId}`}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-black text-white">
                        {formatInr(selection.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="mt-auto grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3">
                  <dt className="text-[9px] font-black uppercase leading-4 tracking-[0.16em] text-[#948daa]">
                    Total purchase
                  </dt>
                  <dd className="mt-1 text-xl font-black text-white">
                    {formatInr(purchase.totalAmount)}
                    <span className="ml-1.5 text-[10px] font-bold text-[#8d86a3]">
                      {purchase.currency}
                    </span>
                  </dd>
                </div>

                <div
                  className={`rounded-2xl border px-3.5 py-3 ${
                    purchase.isWinner
                      ? 'border-amber-300/25 bg-amber-300/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'border-white/[0.08] bg-white/[0.03]'
                  }`}
                >
                  <dt
                    className={`text-[9px] font-black uppercase leading-4 tracking-[0.16em] ${
                      purchase.isWinner
                        ? 'text-amber-200/80'
                        : 'text-[#948daa]'
                    }`}
                  >
                    Winning prize (3×)
                  </dt>
                  <dd
                    className={`mt-1 text-xl font-black ${
                      purchase.isWinner
                        ? 'text-amber-300'
                        : 'text-[#d7d1e5]'
                    }`}
                  >
                    {purchase.winningPrizeAmount === null
                      ? '—'
                      : formatInr(purchase.winningPrizeAmount)}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#948daa]">
                    Winning colour
                  </p>
                  <p className="mt-1.5 flex items-center gap-2 text-sm font-bold text-white">
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: winningHex }}
                    />
                    <span className="truncate">
                      {purchase.winningColor?.colorName ?? '—'}
                    </span>
                  </p>
                </div>

                {purchase.spinner && (
                  <div className="min-w-0 sm:text-right">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#948daa]">
                      Wheel schedule
                    </p>
                    <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#aaa3c0] sm:justify-end">
                      <Clock3
                        className="mt-0.5 h-3 w-3 shrink-0 text-violet-300"
                        aria-hidden="true"
                      />
                      <span>{formatSpinnerSchedule(purchase.spinner)}</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
};
