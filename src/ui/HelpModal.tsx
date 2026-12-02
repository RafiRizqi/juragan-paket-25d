import { BookOpen, Box, Keyboard, Save, ShieldAlert, Store, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const SHORTCUTS = [
  { key: 'Space / Enter', desc: 'Aksi utama tahap aktif' },
  { key: '1 / 2 / 3', desc: 'Pilih kardus S / M / L' },
  { key: 'B / X', desc: 'Pasang / Lewati bubble wrap' },
  { key: 'P', desc: 'Jeda / Lanjutkan waktu' },
  { key: 'H / ?', desc: 'Buka / Tutup panduan' },
  { key: 'Esc', desc: 'Tutup modal panduan / toko' },
];

export function HelpModal() {
  const isHelpOpen = useGameStore((s) => s.isHelpOpen);
  const setHelpOpen = useGameStore((s) => s.setHelpOpen);

  if (!isHelpOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-800 shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-100 text-sky-600">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Panduan Cepat — Juragan Paket 2.5D</h2>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Save className="h-3.5 w-3.5 text-emerald-600" />
                <span>Progres otomatis tersimpan di browser (Auto-Save aktif)</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setHelpOpen(false)}
            aria-label="Tutup panduan"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-amber-50/80 p-3.5 text-xs ring-1 ring-amber-200">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-amber-900">
              <Box className="h-4 w-4 text-amber-600" />
              <span>Alur & Kapasitas Kardus</span>
            </div>
            <ul className="space-y-1 text-slate-700">
              <li>• <b>S</b>: Kapasitas Vol 1–3 | <b>M</b>: Vol 4–6 | <b>L</b>: Vol 7–9.</li>
              <li>• Kardus terlalu kecil tidak bisa dilakban; kardus kebesaran kena potongan Rp 3.000.</li>
              <li>• Klik item, dispenser lakban, & printer langsung di meja 3D atau pakai dock bawah!</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-rose-50/80 p-3.5 text-xs ring-1 ring-rose-200">
            <div className="mb-1.5 flex items-center gap-1.5 font-bold text-rose-900">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              <span>Fragile, Pick-Up & Bonus</span>
            </div>
            <ul className="space-y-1 text-slate-700">
              <li>• Item <b>FRAGILE</b> wajib bubble wrap (-50% bayaran & -10 rep jika lupa).</li>
              <li>• Kurir pick-up datang tiap 2 jam (10:00–17:00). Order <b>EKSPRES</b> bayar 1.5x!</li>
              <li>• Paket sempurna berturut-turut memberi <b>Combo Streak</b> hingga +Rp 5.000.</li>
            </ul>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 ring-1 ring-emerald-200">
          <Store className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>Belanja bundle di <b>Toko</b> hemat 20–35% dibanding beli eceran saat stok habis!</span>
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Keyboard className="h-4 w-4 text-sky-600" />
            <span>Shortcut Keyboard</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {SHORTCUTS.map((s) => (
              <div key={s.key} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 ring-1 ring-slate-200">
                <span className="text-slate-600">{s.desc}</span>
                <kbd className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">{s.key}</kbd>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setHelpOpen(false)}
          className="mt-5 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
        >
          Mulai / Lanjutkan Bermain
        </button>
      </div>
    </div>
  );
}
