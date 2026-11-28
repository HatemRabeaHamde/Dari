-- CreateEnum
CREATE TYPE "ViewingStatus" AS ENUM ('requested', 'confirmed', 'done', 'cancelled');

-- CreateTable
CREATE TABLE "Viewing" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "advisorId" TEXT,
    "status" "ViewingStatus" NOT NULL DEFAULT 'requested',
    "note" TEXT,
    "scheduledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Viewing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Viewing_clientId_createdAt_idx" ON "Viewing"("clientId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Viewing_status_createdAt_idx" ON "Viewing"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Viewing_advisorId_status_idx" ON "Viewing"("advisorId", "status");

-- AddForeignKey
ALTER TABLE "Viewing" ADD CONSTRAINT "Viewing_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Viewing" ADD CONSTRAINT "Viewing_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Viewing" ADD CONSTRAINT "Viewing_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- One open request (requested or confirmed) per client and home: a double click or a retry can't create two.
CREATE UNIQUE INDEX "Viewing_open_per_client_property" ON "Viewing"("clientId", "propertyId") WHERE "status" IN ('requested', 'confirmed');
