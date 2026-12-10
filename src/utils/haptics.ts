export type HapticType = 'light' | 'medium' | 'heavy' | 'selection' | 'success' | 'error';

/**
 * Trigger vibration feedback using the native Android navigator.vibrate API
 */
export function triggerHaptic(type: HapticType = 'light'): boolean {
  if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
    try {
      switch (type) {
        case 'light':
        case 'selection':
          return navigator.vibrate(10);
        case 'medium':
          return navigator.vibrate(20);
        case 'heavy':
          return navigator.vibrate(35);
        case 'success':
          return navigator.vibrate([10, 30, 20]);
        case 'error':
          return navigator.vibrate([30, 40, 30, 40, 30]);
        default:
          return navigator.vibrate(10);
      }
    } catch {
      // Ignore security or permission errors when vibrate is blocked
      return false;
    }
  }
  return false;
}

/**
 * Initializes global event listener so all button and interactive element clicks
 * automatically trigger haptic vibration feedback for a native Android feel.
 */
export function initGlobalHapticFeedback(): () => void {
  if (typeof window === 'undefined') return () => {};

  const handlePointerDown = (event: PointerEvent | MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    // Find closest interactive element
    const interactiveEl = target.closest('button, [role="button"], a, input[type="submit"], input[type="button"], [data-haptic]');
    if (interactiveEl) {
      const customHaptic = interactiveEl.getAttribute('data-haptic') as HapticType | null;
      triggerHaptic(customHaptic || 'light');
    }
  };

  // Listen on pointerdown for immediate tactile response on touch/click
  window.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });

  return () => {
    window.removeEventListener('pointerdown', handlePointerDown, { capture: true });
  };
}
