import { notFound } from "next/navigation";
import { Info } from "lucide-react";
import { BusinessFormLayout } from "@/components/register/BusinessFormLayout";
import { getViewerSession } from "@/lib/auth";
import { getMyListingById } from "@/lib/queries/my-listings";
import { getBusinessFormOptions } from "@/lib/business-form-options";
import { RegisterForm } from "@/app/(public)/register/RegisterForm";
import { phoneForInput, websiteForInput, type BusinessFormValues } from "@/lib/business-form-validation";

interface Props {
  params: { id: string };
}

export default async function MyListingEditPage({ params }: Props) {
  const session = await getViewerSession();
  if (!session?.user?.id) return null;

  const business = await getMyListingById(params.id, session.user.id);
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
    <BusinessFormLayout
      title="Edit business details"
      intro={`Update the sections for ${business.businessName} below. Fields marked * are required.`}
      notice={
        // Owner edits go back through review (app/api/my-listings/[id]/route.ts).
        <p className="mt-4 flex gap-3 rounded-card-sm border border-line bg-primary-soft p-4 text-sm leading-relaxed text-fg">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={2} aria-hidden="true" />
          {business.status === "APPROVED"
            ? "Your listing is live. Saving changes sends it back for review: it will be hidden from the directory until an admin approves it again."
            : business.status === "REJECTED"
              ? "Saving your changes resubmits this listing for review."
              : "Your listing is waiting for review. Your changes will be included in that review."}
        </p>
      }
    >
      <RegisterForm
        mode="owner-edit"
        businessId={business.id}
        initialValues={initialValues}
        initialPhotoUrl={business.photoUrl}
        initialBrochureUrl={business.brochureUrl}
        options={options}
      />
    </BusinessFormLayout>
  );
}
