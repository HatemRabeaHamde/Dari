CREATE INDEX "Property_status_createdAt_id_idx" ON "Property"("status", "createdAt" DESC, "id" DESC);
CREATE INDEX "Property_status_featuredRank_createdAt_id_idx" ON "Property"("status", "featuredRank", "createdAt" DESC, "id" DESC);
CREATE INDEX "Property_status_heroRank_createdAt_id_idx" ON "Property"("status", "heroRank", "createdAt" DESC, "id" DESC);
CREATE INDEX "Property_status_priceEur_id_idx" ON "Property"("status", "priceEur", "id");
CREATE INDEX "Property_status_type_idx" ON "Property"("status", "type");
CREATE INDEX "PropertyMedia_propertyId_position_idx" ON "PropertyMedia"("propertyId", "position");
