import { DioramaCanvas } from './scene/DioramaCanvas';
import { ActionDock } from './ui/ActionDock';
import { DailySummaryModal } from './ui/DailySummaryModal';
import { OrderTicket } from './ui/OrderTicket';
import { TopHud } from './ui/TopHud';

export default function App() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-200">
      <DioramaCanvas />
      <TopHud />
      <OrderTicket />
      <ActionDock />
      <DailySummaryModal />
    </main>
  );
}
