import { Box, Layers, Lock, PackagePlus, Printer, ShieldAlert, SkipForward, XCircle } from 'lucide-react';
import { BOX_CATALOG, boxSizeToMaterialKey, isBoxTooSmall } from '../data/catalog';
import { getRetailUnitCost } from '../data/shop';
import { useGameStore } from '../store/useGameStore';
import type { BoxSize, PackingStep } from '../types/game.types';

const BOX_SIZES: BoxSize[] = ['S', 'M', 'L'];
const PACKING_STEPS: { key: PackingStep; label: string }[] = [
  { key: 'SELECT_BOX', label: '1. Kardus' },
  { key: 'INSERT_ITEMS', label: '2. Barang' },
  { key: 'WRAP_BUBBLE', label: '3. Bubble' },
  { key: 'SEAL_TAPE', label: '4. Lakban' },
  { key: 'PRINT_LABEL', label: '5. Resi' },
];

const Kbd = ({ label }: { label: string }) => (
  <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px] font-bold opacity-85">{label}</kbd>
);

export function ActionDock() {
  const step = useGameStore((s) => s.step);
  const balance = useGameStore((s) => s.balance);
  const orderQueue = useGameStore((s) => s.orderQueue);
  const activeOrder = useGameStore((s) => s.activeOrder);
  const selectedBox = useGameStore((s) => s.selectedBox);
  const insertedItemIds = useGameStore((s) => s.insertedItemIds);
  const materialStock = useGameStore((s) => s.materialStock);
  const upgrades = useGameStore((s) => s.upgrades);
  const takeOrder = useGameStore((s) => s.takeOrder);
  const selectBox = useGameStore((s) => s.selectBox);
  const changeBox = useGameStore((s) => s.changeBox);
  const applyBubbleWrap = useGameStore((s) => s.applyBubbleWrap);
  const skipBubbleWrap = useGameStore((s) => s.skipBubbleWrap);
  const sealTape = useGameStore((s) => s.sealTape);
  const printLabelAndDispatch = useGameStore((s) => s.printLabelAndDispatch);
  const cancelActiveOrder = useGameStore((s) => s.cancelActiveOrder);
  const returnToIdle = useGameStore((s) => s.returnToIdle);

  const nextOrder = orderQueue[0];
  const tooSmall = Boolean(selectedBox && activeOrder && isBoxTooSmall(selectedBox, activeOrder.totalVolume));
  const stuckUndersized = Boolean(
    tooSmall &&
      activeOrder &&
      !BOX_SIZES.some(
        (sz) => !isBoxTooSmall(sz, activeOrder.totalVolume) && (materialStock[boxSizeToMaterialKey(sz)] > 0 || balance >= BOX_CATALOG[sz].cost)
      )
  );
  const stepIdx = PACKING_STEPS.findIndex((s) => s.key === step);
  const bubbleStock = materialStock.bubbleWrap;
  const tapeStock = materialStock.tapeAndLabel;
  const tapeRetail = getRetailUnitCost('tapeAndLabel', upgrades);

  const cancelBtn = (
    <button
      type="button"
      onClick={cancelActiveOrder}
      title="Batalkan order aktif (-5 reputasi)"
      className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
        stuckUndersized ? 'bg-rose-600 text-white ring-2 ring-rose-300 hover:bg-rose-500' : 'bg-white/10 text-slate-300 hover:bg-rose-500/30 hover:text-rose-200'
      }`}
    >
      <XCircle className="h-3.5 w-3.5" />
      <span>Batal (-5 Rep)</span>
    </button>
  );

  const renderChangeBoxBar = (highlight: boolean) => (
    <div className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs ${highlight ? 'bg-rose-500/25 ring-1 ring-rose-400' : 'bg-white/10'}`}>
      <span className="font-semibold text-slate-300">Ganti Kardus:</span>
      {BOX_SIZES.map((size) => {
        const stock = materialStock[boxSizeToMaterialKey(size)];
        return (
          <button
            key={size}
            type="button"
            disabled={size === selectedBox}
            onClick={() => changeBox(size)}
            className={`rounded-lg px-2 py-1 font-bold transition ${size === selectedBox ? 'cursor-not-allowed bg-white/10 text-slate-500' : 'bg-white/15 text-white hover:bg-amber-500 hover:text-slate-950'}`}
          >
            {size} ({stock > 0 ? `Stok ${stock}` : `Rp ${BOX_CATALOG[size].cost.toLocaleString('id-ID')}`})
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="pointer-events-auto fixed bottom-5 left-1/2 z-10 -translate-x-1/2 rounded-2xl bg-slate-900/92 px-4 py-3 text-white shadow-2xl ring-1 ring-white/15 backdrop-blur">
      {stepIdx >= 0 && (
        <div className="mb-2.5 flex items-center justify-center gap-1.5 border-b border-white/10 pb-2">
          {PACKING_STEPS.map((item, idx) => (
            <span key={item.key} className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${idx === stepIdx ? 'bg-amber-400 text-slate-950' : idx < stepIdx ? 'bg-emerald-500/25 text-emerald-300' : 'bg-white/5 text-slate-400'}`}>
              {item.label}
            </span>
          ))}
        </div>
      )}

      {step === 'IDLE' && (
        <div className="flex items-center gap-3">
          {nextOrder && (
            <button type="button" onClick={() => takeOrder(nextOrder.id)} className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-400">
              <PackagePlus className="h-4 w-4" />
              <span>Terima Order ({nextOrder.id})</span>
              <Kbd label="Space" />
            </button>
          )}
          <span className="text-xs text-slate-300">Atau pilih pesanan dari Kartu Antrean di kiri</span>
        </div>
      )}

      {step === 'SELECT_BOX' && activeOrder && (
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="text-xs">
            <div className="font-semibold text-slate-300">Pilih Kardus:</div>
            <div className="font-bold text-amber-300">Total Vol: {activeOrder.totalVolume}</div>
          </div>
          {BOX_SIZES.map((size, idx) => {
            const box = BOX_CATALOG[size];
            const stock = materialStock[boxSizeToMaterialKey(size)];
            return (
              <button key={size} type="button" onClick={() => selectBox(size)} className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-left text-xs transition hover:bg-amber-500 hover:text-slate-950">
                <Box className="h-4 w-4 shrink-0" />
                <div>
                  <div className="flex items-center gap-1.5 font-bold"><span>{box.label} • Kap. {box.capacity}</span><Kbd label={String(idx + 1)} /></div>
                  <div className={`text-[11px] ${stock > 0 ? 'text-emerald-300' : 'text-amber-300'}`}>{stock > 0 ? `Stok ${stock} (Gratis)` : `Eceran Rp ${box.cost.toLocaleString('id-ID')}`}</div>
                </div>
              </button>
            );
          })}
          {cancelBtn}
        </div>
      )}

      {step === 'INSERT_ITEMS' && activeOrder && (
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200">
            <span>{insertedItemIds.length}/{activeOrder.items.length} barang masuk — Klik item di meja / Resi</span>
            <Kbd label="Space" />
          </div>
          {renderChangeBoxBar(false)}
          {cancelBtn}
        </div>
      )}

      {step === 'WRAP_BUBBLE' && activeOrder && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={applyBubbleWrap} className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${activeOrder.hasFragile ? 'bg-sky-400 text-slate-950 hover:bg-sky-300' : 'bg-sky-600 text-white hover:bg-sky-500'}`}>
            <Layers className="h-4 w-4" />
            <span>Pasang Bubble ({bubbleStock > 0 ? `Stok ${bubbleStock}` : 'Eceran Rp 1.000'})</span>
            <Kbd label="B" />
          </button>
          <button type="button" onClick={skipBubbleWrap} className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20">
            <SkipForward className="h-3.5 w-3.5" />
            <span>Lewati</span>
            <Kbd label="X" />
            {activeOrder.hasFragile && <span className="inline-flex items-center gap-0.5 rounded bg-rose-500/80 px-1.5 py-0.5 text-[10px] font-bold text-white"><ShieldAlert className="h-3 w-3" /> Fragile!</span>}
          </button>
          {renderChangeBoxBar(false)}
          {cancelBtn}
        </div>
      )}

      {step === 'SEAL_TAPE' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={sealTape} className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400">
            <Lock className="h-4 w-4" />
            <span>Lakban ({tapeStock > 0 ? `Stok ${tapeStock}` : `Eceran Rp ${tapeRetail.toLocaleString('id-ID')}`})</span>
            <Kbd label="Space" />
          </button>
          {renderChangeBoxBar(tooSmall)}
          {cancelBtn}
        </div>
      )}

      {step === 'PRINT_LABEL' && (
        <button type="button" onClick={printLabelAndDispatch} className="flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400">
          <Printer className="h-4 w-4" />
          <span>Cetak Resi & Kirim Paket</span>
          <Kbd label="Space" />
        </button>
      )}

      {step === 'DISPATCHED' && (
        <div className="flex items-center gap-2.5">
          {nextOrder && (
            <button type="button" onClick={() => takeOrder(nextOrder.id)} className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400">
              <PackagePlus className="h-4 w-4" />
              <span>Terima Order Berikutnya</span>
              <Kbd label="Space" />
            </button>
          )}
          <button type="button" onClick={returnToIdle} className="rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/20">Antrean</button>
        </div>
      )}
    </div>
  );
}
