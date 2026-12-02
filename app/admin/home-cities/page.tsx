import { listCitiesWithHomeFeature } from "@/lib/queries/admin-home-cities";
import { HomeCitiesManager } from "./HomeCitiesManager";

export default async function AdminHomeCitiesPage() {
  const cities = await listCitiesWithHomeFeature();

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink">Browse by City</h1>
      <p className="mt-1 text-sm text-stone">
        Upload city icons and choose extra cities for the home page&apos;s &quot;Browse by City&quot; section. The home
        page shows up to 12 cities: every city with approved listings, sorted by how many it has, then featured cities
        with no listings yet as &quot;Coming soon&quot;. Set a <strong>Position</strong> (1, 2, …) to pin a featured
        city to a fixed spot; leave it empty for automatic order. The drag order below only affects the order of
        &quot;Coming soon&quot; cities.
      </p>

      <div className="mt-6">
        <HomeCitiesManager initialCities={cities} />
      </div>
    </div>
  );
}
