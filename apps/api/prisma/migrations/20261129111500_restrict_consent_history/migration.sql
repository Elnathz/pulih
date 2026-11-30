-- Runtime may revoke consent, but cannot rewrite or delete its history.
REVOKE UPDATE, DELETE, TRUNCATE ON "pulih_private"."consents" FROM pulih_runtime;
GRANT UPDATE ("revoked_at") ON "pulih_private"."consents" TO pulih_runtime;

-- Clear any direct broad privileges before granting the append-only minimum.
REVOKE ALL ON "pulih_private"."audit_logs" FROM pulih_runtime;
GRANT SELECT, INSERT ON "pulih_private"."audit_logs" TO pulih_runtime;
