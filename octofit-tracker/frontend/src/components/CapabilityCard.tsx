import { useEffect, useState, type ReactNode } from 'react';

type ApiItem = Record<string, unknown>;
type Props = {
  title: string;
  description: string;
  loadItems: () => Promise<ApiItem[]>;
  emptyMessage: string;
  renderItem: (item: ApiItem) => ReactNode;
};

function isRecord(value: unknown): value is ApiItem {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isRecordArray(value: unknown): value is ApiItem[] {
  return Array.isArray(value) && value.every(isRecord);
}

export function CapabilityCard({ title, description, loadItems, emptyMessage, renderItem }: Props) {
  const [items, setItems] = useState<ApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchItems() {
      try {
        const collection = await loadItems();
        if (!isRecordArray(collection)) {
          throw new Error(`Invalid response for ${title.toLowerCase()}`);
        }
        if (active) setItems(collection);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchItems();
    return () => {
      active = false;
    };
  }, [loadItems, title]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {loading ? (
          <p role="status">Loading {title.toLowerCase()}...</p>
        ) : error ? (
          <p role="alert">Unable to load {title.toLowerCase()}: {error}</p>
        ) : items.length === 0 ? (
          <p>{emptyMessage}</p>
        ) : (
          <ul>
            {items.map((item, index) => (
              <li key={String(item._id ?? index)}>{renderItem(item)}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
