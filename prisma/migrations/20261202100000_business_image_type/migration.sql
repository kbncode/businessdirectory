-- What the listing photo shows, chosen in the business form. Existing
-- listings stay NULL (the site keeps guessing logo vs photo for them).
CREATE TYPE "BusinessImageType" AS ENUM ('LOGO', 'PHOTO');
ALTER TABLE "businesses" ADD COLUMN "imageType" "BusinessImageType";
