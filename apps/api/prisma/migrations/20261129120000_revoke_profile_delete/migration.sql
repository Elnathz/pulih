-- Physical profile deletion requires the explicit privacy workflow, not runtime CRUD.
REVOKE DELETE ON "pulih_private"."profiles" FROM pulih_runtime;
