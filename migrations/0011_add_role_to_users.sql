ALTER TABLE "users" ADD COLUMN "role" text NOT NULL DEFAULT 'user' CHECK ("role" IN ('user', 'admin'));
CREATE INDEX "idx_users_role" ON "users" ("role");