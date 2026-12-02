import { listActivitiesForAdmin } from "@/lib/queries/admin-activities";
import { ActivitiesManager } from "./ActivitiesManager";

export default async function AdminActivitiesPage() {
  const activities = await listActivitiesForAdmin();

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink">Our Activities</h1>
      <p className="mt-1 text-sm text-stone">
        The cards in the home page&apos;s &quot;Our Activities&quot; section. Only active items are shown, in the order
        below. A column with no active items is hidden.
      </p>

      <div className="mt-6">
        <ActivitiesManager
          initialActivities={activities.map((a) => ({
            id: a.id,
            title: a.title,
            description: a.description,
            type: a.type,
            metaLine: a.metaLine,
            metaIcon: a.metaIcon,
            sortOrder: a.sortOrder,
            isActive: a.isActive,
          }))}
        />
      </div>
    </div>
  );
}
