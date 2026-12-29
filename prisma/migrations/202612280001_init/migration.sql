-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'TRADER', 'SALES');

-- CreateEnum
CREATE TYPE "Mode" AS ENUM ('MAX', 'MIN', 'BAND');

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "login" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMPTZ(3),
    "lastLogin" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" UUID NOT NULL,
    "userId" INTEGER NOT NULL,
    "lastSeen" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Audit" (
    "id" SERIAL NOT NULL,
    "actorId" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Audit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Supplier" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "inn" TEXT NOT NULL,
    "contact" TEXT NOT NULL DEFAULT '',
    "phone" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Loading" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "supplierId" INTEGER NOT NULL,
    "region" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Loading_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Delivery" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Crop" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Crop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Metric" (
    "id" SERIAL NOT NULL,
    "cropId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "mode" "Mode" NOT NULL,
    "norm" DECIMAL(18,6) NOT NULL,
    "tolerance" DECIMAL(18,6) NOT NULL DEFAULT 0,
    "min" DECIMAL(18,6),
    "max" DECIMAL(18,6),
    "retired" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Metric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Stock" (
    "id" SERIAL NOT NULL,
    "loadingId" INTEGER NOT NULL,
    "cropId" INTEGER NOT NULL,
    "total" DECIMAL(18,3) NOT NULL,
    "reserved" DECIMAL(18,3) NOT NULL DEFAULT 0,
    "price" DECIMAL(18,2) NOT NULL,
    "priceDate" DATE NOT NULL,
    "confirmedAt" TIMESTAMPTZ(3) NOT NULL,
    "facts" JSONB NOT NULL DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "Stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Photo" (
    "id" SERIAL NOT NULL,
    "stockId" INTEGER NOT NULL,
    "mime" TEXT NOT NULL,
    "bytes" BYTEA NOT NULL,

    CONSTRAINT "Photo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Movement" (
    "id" SERIAL NOT NULL,
    "stockId" INTEGER NOT NULL,
    "actorId" INTEGER NOT NULL,
    "at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT '',
    "before" DECIMAL(18,3) NOT NULL,
    "after" DECIMAL(18,3) NOT NULL,
    "reservedBefore" DECIMAL(18,3) NOT NULL,
    "reservedAfter" DECIMAL(18,3) NOT NULL,
    "oldPrice" DECIMAL(18,2),
    "price" DECIMAL(18,2) NOT NULL,
    "priceDate" DATE NOT NULL,
    "priceChanged" BOOLEAN NOT NULL,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "Movement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_login_key" ON "User"("login");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_lastSeen_idx" ON "Session"("lastSeen");

-- CreateIndex
CREATE INDEX "Audit_actorId_at_idx" ON "Audit"("actorId", "at");

-- CreateIndex
CREATE UNIQUE INDEX "Supplier_inn_key" ON "Supplier"("inn");

-- CreateIndex
CREATE UNIQUE INDEX "Loading_name_key" ON "Loading"("name");

-- CreateIndex
CREATE INDEX "Loading_supplierId_idx" ON "Loading"("supplierId");

-- CreateIndex
CREATE UNIQUE INDEX "Delivery_name_key" ON "Delivery"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Crop_name_key" ON "Crop"("name");

-- CreateIndex
CREATE INDEX "Metric_cropId_idx" ON "Metric"("cropId");

-- CreateIndex
CREATE INDEX "Stock_cropId_idx" ON "Stock"("cropId");

-- CreateIndex
CREATE INDEX "Stock_confirmedAt_idx" ON "Stock"("confirmedAt");

-- CreateIndex
CREATE INDEX "Stock_priceDate_idx" ON "Stock"("priceDate");

-- CreateIndex
CREATE UNIQUE INDEX "Stock_loadingId_cropId_key" ON "Stock"("loadingId", "cropId");

-- CreateIndex
CREATE INDEX "Photo_stockId_idx" ON "Photo"("stockId");

-- CreateIndex
CREATE INDEX "Movement_stockId_id_idx" ON "Movement"("stockId", "id");

-- CreateIndex
CREATE INDEX "Movement_actorId_idx" ON "Movement"("actorId");

-- CreateIndex
CREATE INDEX "Movement_priceChanged_id_idx" ON "Movement"("priceChanged", "id");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Audit" ADD CONSTRAINT "Audit_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Loading" ADD CONSTRAINT "Loading_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Metric" ADD CONSTRAINT "Metric_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stock" ADD CONSTRAINT "Stock_loadingId_fkey" FOREIGN KEY ("loadingId") REFERENCES "Loading"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Stock" ADD CONSTRAINT "Stock_cropId_fkey" FOREIGN KEY ("cropId") REFERENCES "Crop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Photo" ADD CONSTRAINT "Photo_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "Stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_stockId_fkey" FOREIGN KEY ("stockId") REFERENCES "Stock"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Movement" ADD CONSTRAINT "Movement_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Stock" ADD CONSTRAINT balances CHECK ("total" >= "reserved" AND "reserved" >= 0 AND price > 0);
CREATE UNIQUE INDEX one_live_crop ON "Stock" ("loadingId") WHERE total > 0;
CREATE UNIQUE INDEX loading_ci ON "Loading"(lower(name));
CREATE UNIQUE INDEX crop_ci ON "Crop"(lower(name));
CREATE UNIQUE INDEX delivery_ci ON "Delivery"(lower(name));
CREATE UNIQUE INDEX login_ci ON "User"(lower(login));
ALTER TABLE "Metric" ADD CONSTRAINT valid_metric CHECK (tolerance >= 0 AND (min IS NULL OR min <= norm) AND (max IS NULL OR max >= norm) AND (unit <> '%' OR norm BETWEEN 0 AND 100));
ALTER TABLE "Photo" ADD CONSTRAINT safe_photo CHECK (mime IN ('image/jpeg','image/png') AND octet_length(bytes) BETWEEN 1 AND 10485760);
ALTER TABLE "Movement" ADD CONSTRAINT valid_movement CHECK ("before" >= "reservedBefore" AND "after" >= "reservedAfter" AND "reservedBefore" >= 0 AND "reservedAfter" >= 0 AND price > 0 AND (kind <> 'adjust' OR (length(trim(reason)) > 0 AND "after" <= "before")));
CREATE FUNCTION guard_loading_owner() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD."supplierId" <> NEW."supplierId" AND EXISTS(SELECT 1 FROM "Stock" WHERE "loadingId"=OLD.id) THEN
   RAISE EXCEPTION 'Loading point in use';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_owner BEFORE UPDATE ON "Loading" FOR EACH ROW EXECUTE FUNCTION guard_loading_owner();
CREATE FUNCTION guard_stock_key() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF (OLD."loadingId",OLD."cropId") IS DISTINCT FROM (NEW."loadingId",NEW."cropId") THEN
   RAISE EXCEPTION 'Immutable stock identity';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER immutable_stock BEFORE UPDATE ON "Stock" FOR EACH ROW EXECUTE FUNCTION guard_stock_key();
