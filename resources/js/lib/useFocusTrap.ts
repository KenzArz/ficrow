import { useEffect } from 'react';
import type { RefObject } from 'react';

const focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'textarea:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

export function useFocusTrap(
    containerRef: RefObject<HTMLElement | null>,
    active: boolean,
): void {
    useEffect(() => {
        if (!active) {
            return;
        }

        const container = containerRef.current;

        if (!container) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Tab') {
                return;
            }

            const focusable = Array.from(
                container.querySelectorAll<HTMLElement>(focusableSelector),
            ).filter(
                (element) =>
                    element.offsetParent !== null ||
                    element === document.activeElement,
            );

            if (focusable.length === 0) {
                event.preventDefault();
                return;
            }

            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            const current = document.activeElement;

            if (
                event.shiftKey &&
                (current === first || !container.contains(current))
            ) {
                event.preventDefault();
                last.focus();
                return;
            }

            if (
                !event.shiftKey &&
                (current === last || !container.contains(current))
            ) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [active, containerRef]);
}
