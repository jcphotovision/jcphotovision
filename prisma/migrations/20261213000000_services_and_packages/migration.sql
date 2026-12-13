-- CreateEnum
CREATE TYPE "ServiceStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ServiceMode" AS ENUM ('BOOKABLE', 'CONSULTATION_ONLY', 'QUOTE_ONLY');

-- CreateEnum
CREATE TYPE "BookingMode" AS ENUM ('INSTANT', 'APPROVAL');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENT', 'FIXED');

-- CreateEnum
CREATE TYPE "InquiryKind" AS ENUM ('GENERAL', 'QUOTE', 'CONSULTATION', 'COLLABORATION');

-- CreateEnum
CREATE TYPE "OfferStatus" AS ENUM ('SENT', 'ACCEPTED', 'WITHDRAWN');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "BookingStatus" ADD VALUE 'REQUESTED';
ALTER TYPE "BookingStatus" ADD VALUE 'DECLINED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "InquiryStatus" ADD VALUE 'APPROVED';
ALTER TYPE "InquiryStatus" ADD VALUE 'DECLINED';

-- AlterTable
ALTER TABLE "AvailabilityRule" ADD COLUMN     "serviceId" TEXT;

-- AlterTable
ALTER TABLE "Booking" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "declineReason" TEXT,
ADD COLUMN     "declinedAt" TIMESTAMP(3),
ADD COLUMN     "discountAmount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "discountCodeId" TEXT,
ADD COLUMN     "discountLabel" TEXT,
ADD COLUMN     "requestedAt" TIMESTAMP(3),
ADD COLUMN     "serviceId" TEXT,
ADD COLUMN     "serviceName" TEXT,
ALTER COLUMN "packageId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "BusinessSettings" ADD COLUMN     "approvalPaymentHours" INTEGER NOT NULL DEFAULT 72,
ADD COLUMN     "catalogVersion" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "defaultDepositType" "DepositType" NOT NULL DEFAULT 'FIXED',
ADD COLUMN     "defaultDepositValue" INTEGER NOT NULL DEFAULT 5000;

-- AlterTable
ALTER TABLE "Inquiry" ADD COLUMN     "details" JSONB,
ADD COLUMN     "kind" "InquiryKind" NOT NULL DEFAULT 'GENERAL',
ADD COLUMN     "serviceId" TEXT;

-- AlterTable
ALTER TABLE "Package" ADD COLUMN     "backdropChanges" INTEGER,
ADD COLUMN     "bookingMode" "BookingMode",
ADD COLUMN     "contractTemplateId" TEXT,
ADD COLUMN     "durationLabel" TEXT,
ADD COLUMN     "editedImages" INTEGER,
ADD COLUMN     "locationCount" INTEGER,
ADD COLUMN     "outfitChanges" INTEGER,
ADD COLUMN     "saleEndsAt" TIMESTAMP(3),
ADD COLUMN     "saleLabel" TEXT,
ADD COLUMN     "salePrice" INTEGER,
ADD COLUMN     "saleStartsAt" TIMESTAMP(3),
ADD COLUMN     "useDefaultDeposit" BOOLEAN NOT NULL DEFAULT true,
ALTER COLUMN "depositType" SET DEFAULT 'FIXED',
ALTER COLUMN "depositValue" SET DEFAULT 5000;

-- Packages that already exist keep the deposit they were set up with.
UPDATE "Package" SET "useDefaultDeposit" = false;

-- AlterTable
ALTER TABLE "ServiceCategory" ADD COLUMN     "allowCollaborationRequests" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "allowConsultationRequests" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "allowQuoteRequests" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "bookingMode" "BookingMode" NOT NULL DEFAULT 'INSTANT',
ADD COLUMN     "contractTemplateId" TEXT,
ADD COLUMN     "customAvailability" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mode" "ServiceMode" NOT NULL DEFAULT 'BOOKABLE',
ADD COLUMN     "status" "ServiceStatus" NOT NULL DEFAULT 'DRAFT';

-- Carry the old on/off switch over to the new status, then drop it.
UPDATE "ServiceCategory" SET "status" = CASE WHEN "isActive" THEN 'PUBLISHED'::"ServiceStatus" ELSE 'HIDDEN'::"ServiceStatus" END;
ALTER TABLE "ServiceCategory" DROP COLUMN "isActive";

-- Existing bookings: remember which service they belong to.
UPDATE "Booking" AS b
SET "serviceId" = p."categoryId", "serviceName" = s."name"
FROM "Package" AS p
JOIN "ServiceCategory" AS s ON s."id" = p."categoryId"
WHERE b."packageId" = p."id";

-- CreateTable
CREATE TABLE "DiscountCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "type" "DiscountType" NOT NULL DEFAULT 'PERCENT',
    "value" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "maxRedemptions" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "appliesToAll" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiscountCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Questionnaire" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "intro" TEXT,
    "questions" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Questionnaire_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionnaireResponse" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "questionnaireId" TEXT,
    "title" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionnaireResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomOffer" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "inquiryId" TEXT,
    "serviceId" TEXT,
    "clientName" TEXT NOT NULL,
    "clientEmail" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "price" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "durationLabel" TEXT,
    "depositType" "DepositType" NOT NULL DEFAULT 'FIXED',
    "depositValue" INTEGER NOT NULL DEFAULT 5000,
    "expiresAt" TIMESTAMP(3),
    "status" "OfferStatus" NOT NULL DEFAULT 'SENT',
    "bookingId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_PackageQuestionnaires" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_PackageQuestionnaires_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_ServiceAddOns" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ServiceAddOns_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_DiscountServices" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_DiscountServices_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_DiscountPackages" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_DiscountPackages_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_ServiceQuestionnaires" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_ServiceQuestionnaires_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "DiscountCode_code_key" ON "DiscountCode"("code");

-- CreateIndex
CREATE INDEX "QuestionnaireResponse_bookingId_idx" ON "QuestionnaireResponse"("bookingId");

-- CreateIndex
CREATE UNIQUE INDEX "CustomOffer_token_key" ON "CustomOffer"("token");

-- CreateIndex
CREATE UNIQUE INDEX "CustomOffer_bookingId_key" ON "CustomOffer"("bookingId");

-- CreateIndex
CREATE INDEX "CustomOffer_inquiryId_idx" ON "CustomOffer"("inquiryId");

-- CreateIndex
CREATE INDEX "_PackageQuestionnaires_B_index" ON "_PackageQuestionnaires"("B");

-- CreateIndex
CREATE INDEX "_ServiceAddOns_B_index" ON "_ServiceAddOns"("B");

-- CreateIndex
CREATE INDEX "_DiscountServices_B_index" ON "_DiscountServices"("B");

-- CreateIndex
CREATE INDEX "_DiscountPackages_B_index" ON "_DiscountPackages"("B");

-- CreateIndex
CREATE INDEX "_ServiceQuestionnaires_B_index" ON "_ServiceQuestionnaires"("B");

-- CreateIndex
CREATE INDEX "AvailabilityRule_serviceId_idx" ON "AvailabilityRule"("serviceId");

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceCategory" ADD CONSTRAINT "ServiceCategory_contractTemplateId_fkey" FOREIGN KEY ("contractTemplateId") REFERENCES "ContractTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Package" ADD CONSTRAINT "Package_contractTemplateId_fkey" FOREIGN KEY ("contractTemplateId") REFERENCES "ContractTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AvailabilityRule" ADD CONSTRAINT "AvailabilityRule_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Booking" ADD CONSTRAINT "Booking_discountCodeId_fkey" FOREIGN KEY ("discountCodeId") REFERENCES "DiscountCode"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionnaireResponse" ADD CONSTRAINT "QuestionnaireResponse_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionnaireResponse" ADD CONSTRAINT "QuestionnaireResponse_questionnaireId_fkey" FOREIGN KEY ("questionnaireId") REFERENCES "Questionnaire"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomOffer" ADD CONSTRAINT "CustomOffer_inquiryId_fkey" FOREIGN KEY ("inquiryId") REFERENCES "Inquiry"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomOffer" ADD CONSTRAINT "CustomOffer_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "ServiceCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CustomOffer" ADD CONSTRAINT "CustomOffer_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "Booking"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PackageQuestionnaires" ADD CONSTRAINT "_PackageQuestionnaires_A_fkey" FOREIGN KEY ("A") REFERENCES "Package"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_PackageQuestionnaires" ADD CONSTRAINT "_PackageQuestionnaires_B_fkey" FOREIGN KEY ("B") REFERENCES "Questionnaire"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ServiceAddOns" ADD CONSTRAINT "_ServiceAddOns_A_fkey" FOREIGN KEY ("A") REFERENCES "AddOn"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ServiceAddOns" ADD CONSTRAINT "_ServiceAddOns_B_fkey" FOREIGN KEY ("B") REFERENCES "ServiceCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiscountServices" ADD CONSTRAINT "_DiscountServices_A_fkey" FOREIGN KEY ("A") REFERENCES "DiscountCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiscountServices" ADD CONSTRAINT "_DiscountServices_B_fkey" FOREIGN KEY ("B") REFERENCES "ServiceCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiscountPackages" ADD CONSTRAINT "_DiscountPackages_A_fkey" FOREIGN KEY ("A") REFERENCES "DiscountCode"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_DiscountPackages" ADD CONSTRAINT "_DiscountPackages_B_fkey" FOREIGN KEY ("B") REFERENCES "Package"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ServiceQuestionnaires" ADD CONSTRAINT "_ServiceQuestionnaires_A_fkey" FOREIGN KEY ("A") REFERENCES "Questionnaire"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ServiceQuestionnaires" ADD CONSTRAINT "_ServiceQuestionnaires_B_fkey" FOREIGN KEY ("B") REFERENCES "ServiceCategory"("id") ON DELETE CASCADE ON UPDATE CASCADE;
