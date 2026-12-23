import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const userEmail = 'mona@example.com';

function loadWorkoutSuggestions() {
  return getJson<{ suggestions: Record<string, unknown>[] }>(
    `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`,
  ).then(({ suggestions }) => suggestions);
}

export default function Workouts() {
  return (
    <CapabilityCard
      title="Workout suggestions"
      description="Recommend workouts from activity patterns."
      loadItems={loadWorkoutSuggestions}
      emptyMessage="No workout suggestions yet."
      renderItem={(workout) => `${String(workout.title)} - ${String(workout.reason)}`}
    />
  );
}
