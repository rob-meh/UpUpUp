import { useCallback, useRef } from 'react';
import { type ScrollViewInstance } from 'react-native';

import { clampOffset, offsetToReveal } from './gridScroll';

type Options = {
  axis: 'x' | 'y';
  itemSize: number;
  gap: number;
};

/** A ScrollView along one axis that can be told to bring an item into view. */
export function useRevealScroll({ axis, itemSize, gap }: Options) {
  const ref = useRef<ScrollViewInstance>(null);
  // The offset last asked for, or where the user has scrolled to since.
  const offset = useRef(0);
  // The visible height or width.
  const viewport = useRef(0);

  // `resend` asks again for the last offset: iOS cuts a request short if the content hasn't
  // grown yet, so it is repeated once the size is known.
  const reveal = useCallback(
    (index: number, resend: boolean) => {
      const target = offsetToReveal(index, {
        itemSize,
        gap,
        offset: offset.current,
        viewport: viewport.current,
      });
      if (target !== null) offset.current = target;
      if (target !== null || resend) {
        ref.current?.scrollTo({ [axis]: offset.current, animated: false });
      }
    },
    [axis, itemSize, gap],
  );

  /** For content that has shrunk: scrolls back if the offset is now past its end. */
  const clamp = useCallback(
    (contentLength: number) => {
      const target = clampOffset(offset.current, contentLength, viewport.current);
      if (target === offset.current) return;
      offset.current = target;
      ref.current?.scrollTo({ [axis]: target, animated: false });
    },
    [axis],
  );

  /** Takes note of where the user has scrolled to. */
  const scrolled = useCallback((to: number) => {
    offset.current = to;
  }, []);

  /** Takes note of the visible size, and says whether it changed. */
  const measured = useCallback((size: number) => {
    if (size === viewport.current) return false;
    viewport.current = size;
    return true;
  }, []);

  return { ref, reveal, clamp, scrolled, measured };
}
