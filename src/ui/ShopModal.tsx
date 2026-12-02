import { CheckCircle2, Package, Sparkles, Store, X } from 'lucide-react';
import { UPGRADE_CATALOG, WHOLESALE_BUNDLES, getBundlePrice, getRetailUnitCost, getWholesaleDiscount } from '../data/shop';
import { useGameStore } from '../store/useGameStore';

const fmt = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

export function ShopModal() {
  const isShopOpen = useGameStore((s) => s.isShopOpen);
  const balance = useGameStore((s) => s.balance);
  const materialStock = useGameStore((s) => s.materialStock);
  const upgrades = useGameStore((s) => s.upgrades);
  const setShopOpen = useGameStore((s) => s.setShopOpen);
  const buyWholesaleBundle = useGameStore((s) => s.buyWholesaleBundle);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  if (!isShopOpen) return null;

  const discountPct = Math.round(getWholesaleDiscount(upgrades) * 100);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 text-slate-800 shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Toko Material & Upgrade Gudang</h2>
              <p className="text-xs text-slate-500">
                Saldo: <span className="font-bold text-emerald-700">{fmt(balance)}</span> • Diskon Grosir:{' '}
                <span className="font-bold text-amber-600">{discountPct}%</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShopOpen(false)}
            aria-label="Tutup toko"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <section className="mt-4">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Package className="h-4 w-4 text-amber-600" />
            <span>Belanja Stok Grosir</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {WHOLESALE_BUNDLES.map((bundle) => {
              const price = getBundlePrice(bundle, upgrades);
              const retailTotal = getRetailUnitCost(bundle.key, upgrades) * bundle.quantity;
              const stock = materialStock[bundle.key];
              const canAfford = balance >= price;

              return (
                <div key={bundle.key} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3">
                  <div>
                    <div className="text-xs font-bold text-slate-900">{bundle.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      Stok saat ini: <span className="font-bold text-slate-800">{stock}</span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                      <span className="font-bold text-emerald-700">{fmt(price)}</span>
                      <span className="text-[11px] text-slate-400 line-through">{fmt(retailTotal)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => buyWholesaleBundle(bundle.key)}
                    className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                  >
                    Beli
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
            <Sparkles className="h-4 w-4 text-sky-600" />
            <span>Upgrade Gudang Permanen</span>
          </div>
          <div className="space-y-2.5">
            {UPGRADE_CATALOG.map((upg) => {
              const owned = upgrades.includes(upg.id);
              const canAfford = balance >= upg.cost;

              return (
                <div
                  key={upg.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                    owned ? 'border-emerald-200 bg-emerald-50/70' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{upg.name}</div>
                    <div className="mt-0.5 text-xs text-slate-600">{upg.description}</div>
                  </div>
                  {owned ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Terpasang
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => buyUpgrade(upg.id)}
                      className="shrink-0 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      {fmt(upg.cost)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
