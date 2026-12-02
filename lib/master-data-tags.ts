// Cache tags for Master Data reads. Every admin create/edit/delete/
// (de)activate in lib/queries/admin-master-data.ts revalidates its table's
// tag, which clears every cached read that lists that tag.
export const MASTER_DATA_TAGS = {
  countries: "master-data-countries",
  states: "master-data-states",
  cities: "master-data-cities",
  entities: "master-data-business-entities",
  types: "master-data-business-types",
  mainCategories: "master-data-business-main-categories",
  subCategories: "master-data-business-sub-categories",
} as const;

export const ALL_MASTER_DATA_TAGS = Object.values(MASTER_DATA_TAGS);
