import { CalendarCheck2, PackageCheck, RotateCcw, Star, Sunrise, TriangleAlert } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

export function DailySummaryModal() {
  const isDayEnded = useGameStore((s) => s.isDayEnded);
  const dayNumber = useGameStore((s) => s.dayNumber);
  const balance = useGameStore((s) => s.balance);
  const reputation = useGameStore((s) => s.reputation);
  const dailyStats = useGameStore((s) => s.dailyStats);
  const startNextDay = useGameStore((s) => s.startNextDay);
  const resetGame = useGameStore((s) => s.resetGame);

  if (!isDayEnded) return null;

  const netDailyProfit = balance - dailyStats.startBalance;
  const repDelta = reputation - dailyStats.startReputation;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 text-slate-800 shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <CalendarCheck2 className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Ringkasan Pendapatan Harian</h2>
            <p className="text-xs font-medium text-slate-500">
              Hari ke-{dailyStats.day} • Jam Operasional 08:00 – 17:00
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <PackageCheck className="h-4 w-4" />
              <span>Paket Terkirim</span>
            </div>
            <div className="mt-1 text-xl font-extrabold text-emerald-900">{dailyStats.ordersCompleted}</div>
            <div className="text-[11px] text-emerald-700">{dailyStats.perfectOrders} pesanan sempurna</div>
          </div>

          <div className="rounded-2xl bg-rose-50 p-3 ring-1 ring-rose-200">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
              <TriangleAlert className="h-4 w-4" />
              <span>Keterlambatan</span>
            </div>
            <div className="mt-1 text-xl font-extrabold text-rose-900">{dailyStats.lateOrders}</div>
            <div className="text-[11px] text-rose-700">Denda antrean: {fmt(dailyStats.lateFineExpenses)}</div>
          </div>
        </div>

        <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-4 text-xs ring-1 ring-slate-200">
          <div className="flex justify-between">
            <span className="text-slate-500">Pendapatan Pengiriman</span>
            <span className="font-semibold text-emerald-700">{fmt(dailyStats.grossRevenue)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Biaya Kardus, Bubble & Lakban</span>
            <span className="font-semibold text-rose-600">-{fmt(dailyStats.materialExpenses)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Denda Order Terlewat</span>
            <span className="font-semibold text-rose-600">-{fmt(dailyStats.lateFineExpenses)}</span>
          </div>
          {dailyStats.penaltyDeductions > dailyStats.lateFineExpenses && (
            <div className="flex justify-between text-[11px] text-amber-700">
              <span>Potongan Penalti di Paket Terkirim</span>
              <span>{fmt(dailyStats.penaltyDeductions - dailyStats.lateFineExpenses)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold">
            <span>Profit Bersih Hari Ini</span>
            <span className={netDailyProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'}>
              {netDailyProfit >= 0 ? `+${fmt(netDailyProfit)}` : fmt(netDailyProfit)}
            </span>
          </div>
          <div className="flex justify-between pt-0.5">
            <span className="flex items-center gap-1 text-slate-500">
              <Star className="h-3.5 w-3.5 text-amber-500" />
              Perubahan Reputasi
            </span>
            <span className={`font-bold ${repDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
              {repDelta >= 0 ? `+${repDelta}` : repDelta} ({reputation}/100)
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Saldo Akhir</span>
            <span className="font-bold text-slate-900">{fmt(balance)}</span>
          </div>
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={startNextDay}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Sunrise className="h-4 w-4" />
            <span>Mulai Hari ke-{dayNumber + 1}</span>
          </button>
          <button
            type="button"
            onClick={resetGame}
            title="Reset dari Hari 1"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>
    </div>
  );
}
