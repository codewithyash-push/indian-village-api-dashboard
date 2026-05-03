CREATE TABLE IF NOT EXISTS "countries" (
  "id" SERIAL PRIMARY KEY,
  "name" VARCHAR(120) NOT NULL UNIQUE,
  "code" VARCHAR(10) NOT NULL UNIQUE,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO "countries" ("name", "code")
VALUES ('India', 'IN')
ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name";

ALTER TABLE "states" ADD COLUMN IF NOT EXISTS "code" VARCHAR(20);
ALTER TABLE "states" ADD COLUMN IF NOT EXISTS "country_id" INTEGER;
UPDATE "states" SET "country_id" = (SELECT "id" FROM "countries" WHERE "code" = 'IN') WHERE "country_id" IS NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'states_name_key') THEN
    ALTER TABLE "states" DROP CONSTRAINT "states_name_key";
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'states_country_id_fkey') THEN
    ALTER TABLE "states" ADD CONSTRAINT "states_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "states_country_id_code_key" ON "states"("country_id", "code");
CREATE UNIQUE INDEX IF NOT EXISTS "states_country_id_name_key" ON "states"("country_id", "name");
CREATE INDEX IF NOT EXISTS "states_country_id_idx" ON "states"("country_id");

ALTER TABLE "districts" ADD COLUMN IF NOT EXISTS "code" VARCHAR(20);
ALTER TABLE "subdistricts" ADD COLUMN IF NOT EXISTS "code" VARCHAR(20);
ALTER TABLE "api_clients" ADD COLUMN IF NOT EXISTS "email" VARCHAR(180);
ALTER TABLE "api_clients" ADD COLUMN IF NOT EXISTS "plan_type" VARCHAR(40) NOT NULL DEFAULT 'starter';
CREATE INDEX IF NOT EXISTS "api_clients_email_idx" ON "api_clients"("email");

CREATE TABLE IF NOT EXISTS "user_state_access" (
  "id" SERIAL PRIMARY KEY,
  "api_client_id" INTEGER NOT NULL,
  "state_id" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_state_access_api_client_id_fkey" FOREIGN KEY ("api_client_id") REFERENCES "api_clients"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "user_state_access_state_id_fkey" FOREIGN KEY ("state_id") REFERENCES "states"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "user_state_access_api_client_id_state_id_key" ON "user_state_access"("api_client_id", "state_id");
CREATE INDEX IF NOT EXISTS "user_state_access_state_id_idx" ON "user_state_access"("state_id");

CREATE TABLE IF NOT EXISTS "api_logs" (
  "id" BIGSERIAL PRIMARY KEY,
  "api_client_id" INTEGER,
  "endpoint" VARCHAR(240) NOT NULL,
  "method" VARCHAR(12) NOT NULL,
  "status_code" INTEGER NOT NULL,
  "response_time_ms" DOUBLE PRECISION NOT NULL,
  "ip_address" VARCHAR(80),
  "user_agent" VARCHAR(320),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "api_logs_api_client_id_fkey" FOREIGN KEY ("api_client_id") REFERENCES "api_clients"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "api_logs_created_at_idx" ON "api_logs"("created_at");
CREATE INDEX IF NOT EXISTS "api_logs_api_client_id_created_at_idx" ON "api_logs"("api_client_id", "created_at");
