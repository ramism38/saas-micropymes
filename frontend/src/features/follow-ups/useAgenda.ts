import { useEffect, useState } from 'react';
import { useOpportunities } from '../opportunities/state/useOpportunities';
import { period } from './agenda';

export function useAgenda() {
  const { followUps } = useOpportunities();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  return followUps
    .map(item => ({ ...item, period: period(item, now) }))
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
}
