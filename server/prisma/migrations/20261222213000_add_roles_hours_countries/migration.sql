-- Written by hand, so the places that users already picked are kept.
ALTER TABLE "User" ALTER COLUMN "places" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "places" TYPE TEXT[] USING "places"::TEXT[];
ALTER TABLE "User" ALTER COLUMN "places" SET DEFAULT ARRAY[]::TEXT[];
DROP TYPE "Place";

ALTER TABLE "User" ADD COLUMN "roles" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "hours" TEXT[] DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "Extraction" ADD COLUMN "version" INTEGER NOT NULL DEFAULT 0;
