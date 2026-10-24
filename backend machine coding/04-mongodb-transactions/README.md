# 04 — MongoDB transactions and audit log

Update, soft-delete, and hard-delete operations commit their audit records in MongoDB transactions. Run MongoDB as a replica set; standalone MongoDB does not support multi-document transactions. Audit records are append-only at the schema level.

Code: `src/services/userMutations.js`, `src/models/AuditLog.js`, and the hard-delete route in `src/routes/userRoutes.js`.
