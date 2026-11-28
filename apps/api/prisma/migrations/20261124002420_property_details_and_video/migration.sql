-- AlterTable
ALTER TABLE "Property" ADD COLUMN     "builtYear" INTEGER,
ADD COLUMN     "locationNote" JSONB;

-- AlterTable
ALTER TABLE "PropertyMedia" ADD COLUMN     "posterUrl" TEXT;
