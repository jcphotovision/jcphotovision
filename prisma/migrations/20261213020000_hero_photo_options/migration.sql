-- Home page photo: a focus point and a filter, chosen in the dashboard settings.
ALTER TABLE "BusinessSettings" ADD COLUMN "heroFocusX" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN "heroFocusY" INTEGER NOT NULL DEFAULT 50,
ADD COLUMN "heroFilter" TEXT NOT NULL DEFAULT 'none';

-- The default photo was framed at 75% / 30% so the face stays in view on phones.
UPDATE "BusinessSettings" SET "heroFocusX" = 75, "heroFocusY" = 30 WHERE "heroImage" = '/photos/pink-hearts.webp';
