// How wide the barbell diagram is, and how far it must shrink to fit.
import { sizes } from '../../ui/theme';

const { gap, shaft, sleeveMinWidth, collar, plate } = sizes.plates.barbell;

export type BarbellLayout = {
  /** The visible end of each sleeve, beyond the outermost plate. */
  sleeveWidth: number;
  /** The whole diagram before scaling. */
  naturalWidth: number;
  /** 1 when the load fits. */
  scale: number;
};

export function barbellLayout(platesPerSide: number, availableWidth: number): BarbellLayout {
  // One side without its sleeve end: the plates, the collar and a gap before each part.
  const loaded = platesPerSide * (plate.width + gap) + collar.width + 2 * gap;
  // The shaft never changes. Whatever room is left over goes to the sleeve ends.
  const sleeveWidth = Math.max(sleeveMinWidth, (availableWidth - shaft.width) / 2 - loaded);
  // So this is never narrower than the screen, and the scale never above 1.
  const naturalWidth = shaft.width + 2 * (sleeveWidth + loaded);
  return { sleeveWidth, naturalWidth, scale: availableWidth / naturalWidth };
}
