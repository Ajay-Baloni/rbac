-- Bootstrap the three fixed roles. Registration and role-promotion both
-- look these up by name, so the app is non-functional without them, and
-- there is no separate seed script to create them.
INSERT INTO "Role" ("name")
VALUES ('ADMIN'), ('MANAGER'), ('USER')
ON CONFLICT ("name") DO NOTHING;
