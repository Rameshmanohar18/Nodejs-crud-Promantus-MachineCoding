# 09 — Image upload and processing

Endpoint: `POST /api/avatar/:userId`, authenticated as an Admin or SuperAdmin, multipart field `avatar`. Multer enforces a 10 MB limit; the service verifies file signatures, accepts JPEG/PNG/WebP only, auto-rotates, strips metadata by not preserving it, and writes avatar/full WebP variants with generated filenames.

Code: `src/middleware/uploadAvatar.js`, `src/services/imageService.js`, and `src/routes/avatarRoutes.js`. Local disk storage is for the lab; use object storage for multi-instance deployments.
