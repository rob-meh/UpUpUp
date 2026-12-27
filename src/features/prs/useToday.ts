import { useEffect, useState } from 'react';

import { localDate } from './dates';

/** Today as `YYYY-MM-DD`, kept current while the screen is open. */
export function useToday(): string {
  const [today, setToday] = useState(() => localDate(new Date()));
  useEffect(() => {
    // Checked every second rather than timed for midnight, so it also catches up after the app
    // has been in the background, or the phone's clock or time zone has changed. React only
    // renders again when the day is different.
    const timer = setInterval(() => setToday(localDate(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);
  return today;
}
