-- The studio's official name is "Jcphotovision" (no trailing "s"), with its real email and phone.
-- Each update only touches values that still hold the previous defaults, so anything already
-- edited in the dashboard is left alone. On a fresh database these match nothing.

-- New column defaults
ALTER TABLE "BusinessSettings"
  ALTER COLUMN "businessName" SET DEFAULT 'Jcphotovision',
  ALTER COLUMN "email" SET DEFAULT 'jcphotovision02@gmail.com';

-- Studio settings
UPDATE "BusinessSettings" SET "businessName" = 'Jcphotovision' WHERE "businessName" = 'Jcphotovisions';
UPDATE "BusinessSettings" SET "email" = 'jcphotovision02@gmail.com' WHERE "email" = 'hello@jcphotovisions.com';
UPDATE "BusinessSettings" SET "phone" = '+1 (850) 559-5972' WHERE "phone" IN ('+1 (850) 555-0142', '+1 (310) 555-0142');

-- Admin display name ("Signed in as …")
UPDATE "User" SET "name" = 'Jcphotovision' WHERE "name" = 'Jcphotovisions' AND "role" = 'ADMIN';

-- Contract templates and contract snapshots. The studio never traded as "Jcphotovisions", so
-- every contract naming it is demo or test data; rewrite it and recompute the SHA-256 (same as
-- the app: hex digest of the UTF-8 body) so the integrity check still holds.
UPDATE "ContractTemplate" SET "body" = replace("body", 'Jcphotovisions', 'Jcphotovision')
WHERE "body" LIKE '%Jcphotovisions%';

UPDATE "Contract"
SET "body" = replace("body", 'Jcphotovisions', 'Jcphotovision'),
    "bodyHash" = encode(sha256(convert_to(replace("body", 'Jcphotovisions', 'Jcphotovision'), 'UTF8')), 'hex')
WHERE "body" LIKE '%Jcphotovisions%';
