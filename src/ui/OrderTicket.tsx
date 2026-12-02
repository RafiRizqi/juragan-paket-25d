import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Circle, ClipboardList, Clock, MapPin, PackageCheck, User, Zap } from 'lucide-react';
import { BOX_CATALOG } from '../data/catalog';
import { formatGameTime } from '../data/time';
import { useGameStore } from '../store/useGameStore';

const PANEL_CLASS = 'pointer-events-auto fixed top-20 left-4 z-10 w-80 max-h-[calc(100vh-12rem)] overflow-y-auto rounded-2xl bg-white/95 p-4 text-slate-800 shadow-xl ring-1 ring-slate-200 backdrop-blur';
const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

function SummaryRow({ label, value, valueClass = '' }: { label: string; value: string; valueClass?: string }) {
  return <div className="flex justify-between"><span className="text-slate-500">{label}</span><span className={valueClass}>{value}</span></div>;
}

function DeadlineBadge({ deadline, now }: { deadline: number; now: number }) {
  const late = now > deadline;
  const soon = !late && deadline - now <= 25;
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${late ? 'bg-rose-100 text-rose-700' : soon ? 'bg-amber-100 text-amber-800' : 'bg-sky-100 text-sky-700'}`}>
      <Clock className="h-2.5 w-2.5" />
      {late ? `Terlambat (${formatGameTime(deadline)})` : `Batas ${formatGameTime(deadline)}`}
    </span>
  );
}

export function OrderTicket() {
  const [collapsed, setCollapsed] = useState(false);
  const step = useGameStore((s) => s.step);
  const orderQueue = useGameStore((s) => s.orderQueue);
  const activeOrder = useGameStore((s) => s.activeOrder);
  const selectedBox = useGameStore((s) => s.selectedBox);
  const insertedItemIds = useGameStore((s) => s.insertedItemIds);
  const isBubbleWrapped = useGameStore((s) => s.isBubbleWrapped);
  const currentOrderMaterialCost = useGameStore((s) => s.currentOrderMaterialCost);
  const lastDispatchResult = useGameStore((s) => s.lastDispatchResult);
  const currentTimeMinutes = useGameStore((s) => s.currentTimeMinutes);
  const takeOrder = useGameStore((s) => s.takeOrder);
  const insertItem = useGameStore((s) => s.insertItem);
  const returnToIdle = useGameStore((s) => s.returnToIdle);

  if (collapsed) {
    const label = step === 'IDLE' ? `Antrean (${orderQueue.length})` : step === 'DISPATCHED' && lastDispatchResult ? `Ringkasan ${lastDispatchResult.orderId}` : activeOrder ? `${activeOrder.id} • Vol ${activeOrder.totalVolume}` : 'Resi';
    return (
      <button type="button" onClick={() => setCollapsed(false)} className="pointer-events-auto fixed top-20 left-4 z-10 flex items-center gap-2 rounded-2xl bg-white/95 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-lg ring-1 ring-slate-200 backdrop-blur hover:bg-amber-50">
        <ClipboardList className="h-4 w-4 text-amber-600" />
        <span>{label}</span>
        <ChevronRight className="h-4 w-4 text-slate-400" />
      </button>
    );
  }

  const collapseBtn = (
    <button type="button" onClick={() => setCollapsed(true)} title="Lipat Panel" className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
      <ChevronLeft className="h-4 w-4" />
    </button>
  );

  if (step === 'IDLE') {
    return (
      <aside className={PANEL_CLASS}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ClipboardList className="h-4 w-4 text-amber-600" />
            <span className="text-sm">Antrean Pesanan</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{orderQueue.length} order</span>
            {collapseBtn}
          </div>
        </div>
        <div className="space-y-2.5">
          {orderQueue.map((order) => (
            <div key={order.id} className={`rounded-xl border p-3 ${order.isExpress ? 'border-amber-300 bg-amber-50/70' : 'border-slate-200 bg-slate-50/80'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">{order.id}</span>
                  {order.isExpress && <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"><Zap className="h-2.5 w-2.5" /> EKSPRES 1.5x</span>}
                </div>
                <div className="flex items-center gap-1">
                  {order.hasFragile && <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">FRAGILE</span>}
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">Vol {order.totalVolume}</span>
                </div>
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-xs text-slate-600">
                <span className="truncate">{order.customerName} • {order.destination}</span>
                <DeadlineBadge deadline={order.pickupDeadlineMinutes} now={currentTimeMinutes} />
              </div>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-700">{order.items.length} item • {fmt(order.basePayout)}</span>
                <button type="button" onClick={() => takeOrder(order.id)} className="rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-bold text-slate-950 transition hover:bg-amber-400">Terima Order</button>
              </div>
            </div>
          ))}
        </div>
      </aside>
    );
  }

  if (step === 'DISPATCHED' && lastDispatchResult) {
    const nextOrder = orderQueue[0];
    const r = lastDispatchResult;
    return (
      <aside className={PANEL_CLASS}>
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-emerald-700"><PackageCheck className="h-5 w-5" /><span className="text-sm">Ringkasan {r.orderId}</span></div>
          {collapseBtn}
        </div>
        <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
          <SummaryRow label="Kardus Dipakai" value={`${r.boxSize} (Rekomendasi: ${r.recommendedBoxSize})`} valueClass="font-semibold" />
          <SummaryRow label="Bayaran Dasar" value={fmt(r.basePayout)} />
          {r.streakBonus > 0 && <SummaryRow label="Bonus Streak" value={`+${fmt(r.streakBonus)}`} valueClass="font-bold text-orange-600" />}
          {r.upgradeBonus > 0 && <SummaryRow label="Bonus Printer Pro" value={`+${fmt(r.upgradeBonus)}`} valueClass="font-bold text-sky-600" />}
          <SummaryRow label="Bayaran Akhir" value={fmt(r.finalPayout)} valueClass="font-bold text-emerald-700" />
          <SummaryRow label="Est. Biaya Material" value={`-${fmt(r.totalMaterialCost)}`} valueClass="text-rose-600" />
          <div className="flex justify-between border-t border-slate-200 pt-1.5 font-bold">
            <span>Profit Bersih</span>
            <span className={r.netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}>{fmt(r.netProfit)}</span>
          </div>
          <SummaryRow label="Reputasi" value={r.reputationDelta >= 0 ? `+${r.reputationDelta}` : String(r.reputationDelta)} valueClass={`font-bold ${r.reputationDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'}`} />
        </div>
        {r.penalties.length > 0 && (
          <div className="mt-3 space-y-1 rounded-xl bg-rose-50 p-2.5 text-xs text-rose-700 ring-1 ring-rose-200">
            <div className="font-bold">Catatan Penalti:</div>
            {r.penalties.map((p) => <div key={p.code}>• {p.label}</div>)}
          </div>
        )}
        <div className="mt-3 flex gap-2">
          {nextOrder && <button type="button" onClick={() => takeOrder(nextOrder.id)} className="flex-1 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400">Terima Order</button>}
          <button type="button" onClick={returnToIdle} className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">Lihat Antrean</button>
        </div>
      </aside>
    );
  }

  if (!activeOrder) return null;

  return (
    <aside className={PANEL_CLASS}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-amber-600">{activeOrder.id}</span>
            {activeOrder.isExpress && <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950"><Zap className="h-2.5 w-2.5" /> EKSPRES</span>}
            <DeadlineBadge deadline={activeOrder.pickupDeadlineMinutes} now={currentTimeMinutes} />
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-sm font-bold text-slate-900"><User className="h-3.5 w-3.5 text-slate-500" /><span>{activeOrder.customerName}</span></div>
          <div className="flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" /><span>{activeOrder.destination}</span></div>
        </div>
        <div className="flex flex-col items-end gap-1">
          {collapseBtn}
          <div className="text-xs font-bold text-emerald-700">{fmt(activeOrder.basePayout)}</div>
          <div className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">Total Vol: {activeOrder.totalVolume}</div>
        </div>
      </div>

      {activeOrder.hasFragile && (
        <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>FRAGILE — Wajib pasang bubble wrap!</span>
        </div>
      )}

      <div className="mt-3">
        <div className="mb-1.5 text-xs font-bold text-slate-700">Daftar Barang ({insertedItemIds.length}/{activeOrder.items.length})</div>
        <div className="space-y-1.5">
          {activeOrder.items.map((item) => {
            const inserted = insertedItemIds.includes(item.instanceId);
            const canInsert = step === 'INSERT_ITEMS' && !inserted;
            return (
              <button
                key={item.instanceId}
                type="button"
                disabled={!canInsert}
                onClick={() => insertItem(item.instanceId)}
                className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left text-xs transition ${inserted ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : canInsert ? 'border-amber-300 bg-amber-50/70 hover:bg-amber-100' : 'border-slate-200 bg-slate-50 text-slate-600'}`}
              >
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full ring-1 ring-black/15" style={{ backgroundColor: item.color }} />
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-[11px] text-slate-500">Vol {item.size} {item.fragile ? '• Fragile' : ''}</div>
                  </div>
                </div>
                {inserted ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4 text-slate-400" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-2 text-center text-[11px]">
        <div><div className="text-slate-500">Kardus</div><div className="font-bold">{selectedBox ? BOX_CATALOG[selectedBox].label : '-'}</div></div>
        <div><div className="text-slate-500">Bubble</div><div className="font-bold">{isBubbleWrapped ? 'Ya' : 'Belum'}</div></div>
        <div><div className="text-slate-500">Material</div><div className="font-bold">{fmt(currentOrderMaterialCost)}</div></div>
      </div>
    </aside>
  );
}
