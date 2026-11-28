/*
  Warnings:

  - Added the required column `contactPhone` to the `Viewing` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Viewing" ADD COLUMN     "contactPhone" TEXT NOT NULL;
