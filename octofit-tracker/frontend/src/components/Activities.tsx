import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

function loadActivities() {
  return getJson<{ activities: Record<string, unknown>[] }>('/api/activities')
    .then(({ activities }) => activities);
}

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      loadItems={loadActivities}
      emptyMessage="No activities yet."
      renderItem={(activity) => `${String(activity.type)} - ${String(activity.minutes)} minutes - ${String(activity.points)} points`}
    />
  );
}
