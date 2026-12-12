-- Require every project to have an owner.
ALTER TABLE "Projects"
ALTER COLUMN "userId" SET NOT NULL;