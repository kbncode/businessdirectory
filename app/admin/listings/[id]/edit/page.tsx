import { notFound } from "next/navigation";
import { getBusinessForAdmin } from "@/lib/queries/admin-business";
import { getBusinessFormOptions } from "@/lib/business-form-options";
import { RegisterForm } from "@/app/(public)/register/RegisterForm";
import { phoneForInput, websiteForInput, type BusinessFormValues } from "@/lib/business-form-validation";

export default async function AdminEditListingPage({ params }: { params: { id: string } }) {
  const business = await getBusinessForAdmin(params.id);
  if (!business) notFound();

  const initialValues: BusinessFormValues = {
    ownerName: business.ownerName,
    businessName: business.businessName,
    establishedYear: business.establishedYear ? String(business.establishedYear) : "",
    entityId: business.entityId,
    typeId: business.typeId,
    // The form shows "+91" and "https://" in their own boxes.
    businessPhone: phoneForInput(business.businessPhone),
    personalPhone: phoneForInput(business.personalPhone),
    email: business.email ?? "",
    website: websiteForInput(business.website),
    mainCategoryId: business.mainCategoryId,
    subCategoryIds: business.subCategories.map((m) => m.subCategoryId),
    countryId: business.countryId,
    stateId: business.stateId ?? "",
    cityId: business.cityId ?? "",
    area: business.area ?? "",
    nativePlace: business.nativePlace ?? "",
    address: business.address ?? "",
    about: business.about ?? "",
    productsServices: business.productsServices ?? "",
    experience: business.experience ?? "",
    socialLinks: business.socialLinks ?? "",
    additionalNote: business.additionalNote ?? "",
    imageType: business.imageType ?? "",
  };

  // Every choice from Master Data. Passing the saved values preloads the
  // cascaded lists (states, cities, sub-categories) so all are preselected.
  const options = await getBusinessFormOptions(initialValues);

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink">Edit business details</h1>
      <p className="mt-1 text-sm text-stone">{business.businessName}</p>

      <div className="mt-6 rounded-sm border border-sand bg-paper p-6">
        <RegisterForm
          mode="edit"
          businessId={business.id}
          initialValues={initialValues}
          initialPhotoUrl={business.photoUrl}
          initialBrochureUrl={business.brochureUrl}
          options={options}
          // The admin panel is narrower and has no need for the progress sidebar.
          showSidebar={false}
        />
      </div>
    </div>
  );
}
