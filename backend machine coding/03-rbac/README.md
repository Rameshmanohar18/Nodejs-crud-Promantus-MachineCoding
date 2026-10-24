# 03 — Role-based access control

`Admin` can perform normal user operations; `SuperAdmin` alone can hard-delete or manage administrators. Seed the first SuperAdmin with `npm run seed:superadmin` after setting `SUPERADMIN_*` variables in `.env`. The seed script is idempotent and never promotes or overwrites an existing account. A SuperAdmin can create Admin accounts with `POST /api/admins` and promote one with `PATCH /api/admins/:id/promote`.

Code: `src/middleware/authorizeRole.js`, protected routes in `src/routes/userRoutes.js`, and `scripts/seedSuperAdmin.js`.
