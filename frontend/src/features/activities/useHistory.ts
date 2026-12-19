import { useCallback, useState } from 'react';
import { type Activity, type RecordActivity } from './history';

export function useHistory() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const record = useCallback<RecordActivity>((opportunityId, type, description = '') => {
    const event = {
      id: crypto.randomUUID(), opportunityId, type, description: description.trim(),
      occurredAt: new Date().toISOString(),
    };
    setActivities(current => [event, ...current]);
  }, []);
  return { activities, record };
}
