import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getViewerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { applyBusinessEdit } from "@/lib/business-edit";
import { revalidateHome } from "@/lib/home-cache";
import { sendEmail } from "@/lib/email";
import AdminNewSubmission from "@/emails/AdminNewSubmission";

// sharp (via compressImage, inside applyBusinessEdit) needs the Node.js
// runtime — never move this route to Edge.
export const runtime = "nodejs";
export const maxDuration = 30;

const ADMIN_ALERT_EMAIL = "kbn.gky@gmail.com";

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const session = await getViewerSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "You must be logged in to edit a listing." }, { status: 401 });
  }

  const existing = await prisma.business.findUnique({ where: { id: params.id } });
  if (!existing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }
  if (existing.submittedById !== session.user.id) {
    return NextResponse.json({ error: "You can only edit your own listings." }, { status: 403 });
  }

  const formData = await request.formData();
  const result = await applyBusinessEdit(existing, formData);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, fieldErrors: result.fieldErrors }, { status: result.status });
  }

  // Owner edits go back through review: an APPROVED listing returns to
  // PENDING (hidden from the public site until an admin approves it again),
  // and editing a REJECTED listing resubmits it. Admin edits
  // (/api/admin/businesses/[id]) don't change the status.
  let business = result.business;
  const needsReview = existing.status === "APPROVED" || existing.status === "REJECTED";
  if (needsReview) {
    business = await prisma.business.update({
      where: { id: existing.id },
      data: { status: "PENDING", rejectionReason: null },
    });

    try {
      const category = await prisma.businessMainCategory.findUnique({
        where: { id: business.mainCategoryId },
        select: { name: true },
      });
      await sendEmail(
        ADMIN_ALERT_EMAIL,
        `Listing updated, needs review: ${business.businessName}`,
        AdminNewSubmission({
          businessName: business.businessName,
          category: category?.name ?? "",
          city: business.city,
          submitterEmail: session.user.email ?? "",
        })
      );
    } catch (emailError) {
      console.error(`Failed to send re-review alert for business ${business.id}:`, emailError);
    }
  }

  revalidatePath(`/business/${business.slug}`);
  revalidateHome("listings");
  return NextResponse.json({ business, sentForReview: needsReview });
}
