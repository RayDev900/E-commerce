-- AlterTable
ALTER TABLE "wishlists" ALTER COLUMN "id" DROP DEFAULT;

-- RenameIndex
ALTER INDEX "wishlists_userId_productId_key" RENAME TO "wishlists_user_id_product_id_key";
