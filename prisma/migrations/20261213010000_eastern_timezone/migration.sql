-- The studio is in Tallahassee, Florida: new studio settings default to Eastern time.
ALTER TABLE "BusinessSettings" ALTER COLUMN "timezone" SET DEFAULT 'America/New_York';
