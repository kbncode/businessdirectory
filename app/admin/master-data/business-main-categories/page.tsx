import { listBusinessMainCategories } from "@/lib/queries/admin-master-data";
import { MasterDataManager } from "@/components/admin/MasterDataManager";

// Name, slug, icon, colour, order and active flag in one place. Used by the
// home page category cards, /browse (filters, chips, ?category=<slug>) and
// the business form.
export default async function AdminBusinessMainCategoriesPage() {
  const categories = await listBusinessMainCategories();

  return (
    <MasterDataManager
      tableSlug="business-main-categories"
      entityLabel="Main category"
      items={categories}
      childLabel="sub-categories"
      look="category"
    />
  );
}
