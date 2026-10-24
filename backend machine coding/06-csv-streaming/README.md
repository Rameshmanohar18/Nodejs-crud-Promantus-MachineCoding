# 06 — CSV import and export

Import endpoint: `POST /api/users/csv/import` with a multipart field named `file`; expected columns are `name,email,password`. Rows are processed in batches of 500 with an unordered bulk insert and a bounded error summary. Export endpoint: `GET /api/users/csv/export`; a Mongoose cursor streams CSV rows to the response.

Code: `src/middleware/uploadCsv.js`, `src/services/csvService.js`, and `src/routes/csvRoutes.js`.
