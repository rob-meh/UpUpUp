import { createContext } from 'react';

/**
 * Lets a control hear about taps elsewhere on its Screen. Calls the listener on
 * every touch the screen receives, and returns a function that stops it.
 */
export const TouchAwayContext = createContext<(listener: () => void) => () => void>(() => () => {});
