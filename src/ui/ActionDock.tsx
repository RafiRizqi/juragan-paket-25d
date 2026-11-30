import { Box, Layers, Lock, PackagePlus, Printer, ShieldAlert, SkipForward } from 'lucide-react';
import { BOX_CATALOG, boxSizeToMaterialKey, isBoxTooSmall } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { BoxSize } from '../types/game.types';

const BOX_SIZES: BoxSize[] = ['S', 'M', 'L'];

export function ActionDock() {
  const step = useGameStore((s) => s.step);
  const orderQueue = useGameStore((s) => s.orderQueue);
  const activeOrder = useGameStore((s) => s.activeOrder);
  const selectedBox = useGameStore((s) => s.selectedBox);
  const insertedItemIds = useGameStore((s) => s.insertedItemIds);
  const materialStock = useGameStore((s) => s.materialStock);
  const takeOrder = useGameStore((s) => s.takeOrder);
  const selectBox = useGameStore((s) => s.selectBox);
  const changeBox = useGameStore((s) => s.changeBox);
  const applyBubbleWrap = useGameStore((s) => s.applyBubbleWrap);
  const skipBubbleWrap = useGameStore((s) => s.skipBubbleWrap);
  const sealTape = useGameStore((s) => s.sealTape);
  const printLabelAndDispatch = useGameStore((s) => s.printLabelAndDispatch);
  const returnToIdle = useGameStore((s) => s.returnToIdle);

  const nextOrder = orderQueue[0];
  const tooSmall = Boolean(selectedBox && activeOrder && isBoxTooSmall(selectedBox, activeOrder.totalVolume));

  const renderChangeBoxBar = (highlight: boolean) => (
    <div
      className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs ${
        highlight ? 'bg-rose-500/25 ring-1 ring-rose-400' : 'bg-white/10'
      }`}
    >
      <span className="font-semibold text-slate-300">Ganti Kardus:</span>
      {BOX_SIZES.map((size) => (
        <button
          key={size}
          type="button"
          disabled={size === selectedBox}
          onClick={() => changeBox(size)}
          className={`rounded-lg px-2 py-1 font-bold transition ${
            size === selectedBox
              ? 'cursor-not-allowed bg-white/10 text-slate-500'
              : 'bg-white/15 text-white hover:bg-amber-500 hover:text-slate-950'
          }`}
        >
          {size} (Rp {BOX_CATALOG[size].cost.toLocaleString('id-ID')})
        </button>
      ))}
    </div>
  );

  return (
    <div className="pointer-events-auto fixed bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-2xl bg-slate-900/92 px-4 py-3 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur">
      {step === 'IDLE' && (
        <div className="flex items-center gap-3">
          {nextOrder && (
            <button
              type="button"
              onClick={() => takeOrder(nextOrder.id)}
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
            >
              <PackagePlus className="h-4 w-4" />
              <span>Terima Order ({nextOrder.id})</span>
            </button>
          )}
          <span className="text-xs text-slate-300">Atau pilih pesanan dari Kartu Antrean di kiri</span>
        </div>
      )}

      {step === 'SELECT_BOX' && (
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold text-slate-300">Pilih Kardus:</span>
          {BOX_SIZES.map((size) => {
            const box = BOX_CATALOG[size];
            const stock = materialStock[boxSizeToMaterialKey(size)];
            return (
              <button
                key={size}
                type="button"
                onClick={() => selectBox(size)}
                className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-left text-xs transition hover:bg-amber-500 hover:text-slate-950"
              >
                <Box className="h-4 w-4 shrink-0" />
                <div>
                  <div className="font-bold">
                    {box.label} • Kap. {box.capacity}
                  </div>
                  <div className="text-[11px] opacity-80">
                    Rp {box.cost.toLocaleString('id-ID')} • Stok {stock}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {step === 'INSERT_ITEMS' && activeOrder && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200">
            {insertedItemIds.length}/{activeOrder.items.length} barang masuk — Klik item di Kartu Resi atau meja
          </div>
          {renderChangeBoxBar(false)}
        </div>
      )}

      {step === 'WRAP_BUBBLE' && activeOrder && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={applyBubbleWrap}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeOrder.hasFragile
                ? 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                : 'bg-sky-600 text-white hover:bg-sky-500'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Pasang Bubble Wrap (Rp 1.000)</span>
          </button>

          <button
            type="button"
            onClick={skipBubbleWrap}
            className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span>Lewati</span>
            {activeOrder.hasFragile && (
              <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/80 px-1.5 py-0.5 text-[10px] font-bold text-white">
                <ShieldAlert className="h-3 w-3" /> Fragile!
              </span>
            )}
          </button>

          {renderChangeBoxBar(false)}
        </div>
      )}

      {step === 'SEAL_TAPE' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={sealTape}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Lock className="h-4 w-4" />
            <span>Lakban Kardus (Rp 500)</span>
          </button>
          {renderChangeBoxBar(tooSmall)}
        </div>
      )}

      {step === 'PRINT_LABEL' && (
        <button
          type="button"
          onClick={printLabelAndDispatch}
          className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          <Printer className="h-4 w-4" />
          <span>Cetak Resi & Kirim Paket</span>
        </button>
      )}

      {step === 'DISPATCHED' && (
        <div className="flex items-center gap-2.5">
          {nextOrder && (
            <button
              type="button"
              onClick={() => takeOrder(nextOrder.id)}
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              <PackagePlus className="h-4 w-4" />
              <span>Terima Order Berikutnya</span>
            </button>
          )}
          <button
            type="button"
            onClick={returnToIdle}
            className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20"
          >
            Antrean
          </button>
        </div>
      )}
    </div>
  );
}
