import { listCities, listStates, listCountries } from "@/lib/queries/admin-master-data";
import { MasterDataManager } from "@/components/admin/MasterDataManager";

export default async function AdminCitiesPage() {
  const [cities, states, countries] = await Promise.all([listCities(), listStates(), listCountries()]);

  // A city belongs to a state, or directly to a country that has no states.
  const countriesWithStates = new Set(states.map((s) => s.parentId));
  const countryName = new Map(countries.map((c) => [c.id, c.name]));
  const parentOptions = [
    ...states.map((s) => ({ id: s.id, name: `${s.name} (${countryName.get(s.parentId ?? "") ?? "?"})` })),
    ...countries
      .filter((c) => !countriesWithStates.has(c.id))
      .map((c) => ({ id: c.id, name: `${c.name} (country, no states)` })),
  ];

  return (
    <MasterDataManager
      tableSlug="cities"
      entityLabel="City"
      items={cities}
      parentOptions={parentOptions}
      parentLabel="State or country"
      parentHint="Pick the state. For a country without states, pick the country itself."
      searchable
      paginated
      look="city"
    />
  );
}
