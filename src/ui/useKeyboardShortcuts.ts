import { useEffect } from 'react';
import { isBoxTooSmall } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import type { BoxSize } from '../types/game.types';

const NUMBER_TO_BOX: Record<string, BoxSize> = { '1': 'S', '2': 'M', '3': 'L' };

export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;

      const s = useGameStore.getState();
      if (e.key === 'Escape') {
        if (s.isHelpOpen) {
          e.preventDefault();
          s.setHelpOpen(false);
        } else if (s.isShopOpen) {
          e.preventDefault();
          s.setShopOpen(false);
        } else if (s.isTimePaused) {
          e.preventDefault();
          s.toggleTimePause();
        }
        return;
      }
      if ((e.key.toLowerCase() === 'h' || e.key === '?') && !s.gameOverReason) {
        e.preventDefault();
        s.setShopOpen(false);
        s.setHelpOpen(!s.isHelpOpen);
        return;
      }
      if (s.isDayEnded || s.isShopOpen || s.isHelpOpen || s.gameOverReason) return;

      const key = e.key.toLowerCase();
      if (key === 'p') {
        e.preventDefault();
        s.toggleTimePause();
        return;
      }
      if (s.isTimePaused) return;

      if (key === '1' || key === '2' || key === '3') {
        const size = NUMBER_TO_BOX[key];
        if (s.step === 'SELECT_BOX') {
          e.preventDefault();
          s.selectBox(size);
        } else if (s.step === 'SEAL_TAPE' && s.selectedBox && s.activeOrder && isBoxTooSmall(s.selectedBox, s.activeOrder.totalVolume)) {
          e.preventDefault();
          s.changeBox(size);
        }
        return;
      }

      if (key === 'b' && s.step === 'WRAP_BUBBLE') {
        e.preventDefault();
        s.applyBubbleWrap();
        return;
      }
      if (key === 'x' && s.step === 'WRAP_BUBBLE') {
        e.preventDefault();
        s.skipBubbleWrap();
        return;
      }

      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        if ((s.step === 'IDLE' || s.step === 'DISPATCHED') && s.orderQueue[0]) {
          s.takeOrder(s.orderQueue[0].id);
        } else if (s.step === 'INSERT_ITEMS' && s.activeOrder) {
          const nextItem = s.activeOrder.items.find((item) => !s.insertedItemIds.includes(item.instanceId));
          if (nextItem) s.insertItem(nextItem.instanceId);
        } else if (s.step === 'WRAP_BUBBLE') {
          s.applyBubbleWrap();
        } else if (s.step === 'SEAL_TAPE') {
          s.sealTape();
        } else if (s.step === 'PRINT_LABEL') {
          s.printLabelAndDispatch();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
