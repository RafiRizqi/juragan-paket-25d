import { DioramaCanvas } from './scene/DioramaCanvas';
import { ActionDock } from './ui/ActionDock';
import { DailySummaryModal } from './ui/DailySummaryModal';
import { FloatingPopups } from './ui/FloatingPopups';
import { HelpModal } from './ui/HelpModal';
import { OrderTicket } from './ui/OrderTicket';
import { PauseOverlay } from './ui/PauseOverlay';
import { ShopModal } from './ui/ShopModal';
import { TopHud } from './ui/TopHud';
import { useKeyboardShortcuts } from './ui/useKeyboardShortcuts';

export default function App() {
  useKeyboardShortcuts();

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-200">
      <DioramaCanvas />
      <TopHud />
      <OrderTicket />
      <FloatingPopups />
      <ActionDock />
      <PauseOverlay />
      <DailySummaryModal />
      <ShopModal />
      <HelpModal />
    </main>
  );
}
