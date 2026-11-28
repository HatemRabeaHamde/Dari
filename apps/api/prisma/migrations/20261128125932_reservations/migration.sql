-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('pending_deposit', 'deposit_paid', 'cancelled');

-- CreateTable
CREATE TABLE "Reservation" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "advisorId" TEXT,
    "status" "ReservationStatus" NOT NULL DEFAULT 'pending_deposit',
    "contactPhone" TEXT NOT NULL,
    "priceEur" INTEGER NOT NULL,
    "depositEur" INTEGER NOT NULL,
    "depositPaidAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Reservation_clientId_createdAt_idx" ON "Reservation"("clientId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Reservation_status_createdAt_idx" ON "Reservation"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Reservation_advisorId_status_idx" ON "Reservation"("advisorId", "status");

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reservation" ADD CONSTRAINT "Reservation_advisorId_fkey" FOREIGN KEY ("advisorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- One active reservation per unit: two clients can never hold the same unit.
CREATE UNIQUE INDEX "Reservation_active_per_unit" ON "Reservation"("unitId") WHERE "status" IN ('pending_deposit', 'deposit_paid');
