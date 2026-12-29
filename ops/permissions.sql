REVOKE ALL ON "_prisma_migrations" FROM uolp_app;
REVOKE UPDATE, DELETE ON "Audit", "Movement" FROM uolp_app;
REVOKE DELETE ON "User", "Stock" FROM uolp_app;
