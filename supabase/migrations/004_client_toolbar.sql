-- Lets an admin hide PinUp's top bar (and with it the comments button) from clients,
-- so the client link shows the prototype on its own. Defaults to showing it,
-- which keeps every existing project as it was.
ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS show_client_toolbar BOOLEAN NOT NULL DEFAULT true;
