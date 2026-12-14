-- CreateIndex
CREATE INDEX "transports_scheduled_at_id_idx" ON "transports"("scheduled_at", "id");

-- CreateIndex
CREATE INDEX "transports_status_scheduled_at_id_idx" ON "transports"("status", "scheduled_at", "id");

-- CreateIndex
CREATE INDEX "transports_country_scheduled_at_id_idx" ON "transports"("country", "scheduled_at", "id");
