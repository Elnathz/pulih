BEGIN;

-- Lock the retired role before removing grants so no concurrent grant can
-- attach to it through the foreign key. Audit records refer to profiles.
SELECT id FROM pulih_private.roles WHERE code = 'MODERATOR' FOR UPDATE;

DELETE FROM pulih_private.user_roles AS user_role
USING pulih_private.roles AS role
WHERE role.code = 'MODERATOR' AND user_role.role_id = role.id;

DELETE FROM pulih_private.roles WHERE code = 'MODERATOR';

COMMIT;
