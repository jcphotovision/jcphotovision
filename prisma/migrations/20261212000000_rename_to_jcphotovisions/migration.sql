-- Rename the studio from "Jasmine Gallery" to "Jcphotovisions".
-- Each update only touches values that still hold the old demo defaults, so anything
-- already edited in the dashboard is left alone. On a fresh database these match nothing.

-- New column defaults
ALTER TABLE "BusinessSettings"
  ALTER COLUMN "businessName" SET DEFAULT 'Jcphotovisions',
  ALTER COLUMN "email" SET DEFAULT 'hello@jcphotovisions.com';

-- Studio settings
UPDATE "BusinessSettings" SET "businessName" = 'Jcphotovisions' WHERE "businessName" = 'Jasmine Gallery';
UPDATE "BusinessSettings" SET "email" = 'hello@jcphotovisions.com' WHERE "email" = 'hello@jasminegallery.com';
UPDATE "BusinessSettings" SET "instagram" = 'jcphotovisions' WHERE "instagram" = 'jasminegallery';

-- Admin display name ("Signed in as …")
UPDATE "User" SET "name" = 'Jcphotovisions' WHERE "name" = 'Jasmine' AND "role" = 'ADMIN';

-- Demo inquiry addressed to the old name
UPDATE "Inquiry" SET "message" = replace("message", 'Hi Jasmine!', 'Hi there!')
WHERE "message" LIKE 'Hi Jasmine!%';

-- Contract templates and contract snapshots. The studio never traded as "Jasmine Gallery",
-- so every contract naming it is demo or test data; rewrite it and recompute the SHA-256
-- (same as the app: hex digest of the UTF-8 body) so the integrity check still holds.
UPDATE "ContractTemplate" SET "body" = replace("body", 'Jasmine Gallery', 'Jcphotovisions')
WHERE "body" LIKE '%Jasmine Gallery%';

UPDATE "Contract"
SET "body" = replace("body", 'Jasmine Gallery', 'Jcphotovisions'),
    "bodyHash" = encode(sha256(convert_to(replace("body", 'Jasmine Gallery', 'Jcphotovisions'), 'UTF8')), 'hex')
WHERE "body" LIKE '%Jasmine Gallery%';
