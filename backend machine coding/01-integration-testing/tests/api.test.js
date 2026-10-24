import request from "supertest";
import jwt from "jsonwebtoken";
import Admin from "../../src/models/Admin.js";
import app from "../../src/app.js";

const auth = () => ({ Authorization: `Bearer ${globalThis.testAdminToken}` });

describe("User API integration", () => {
  it("rejects unauthenticated user listing", async () => {
    const response = await request(app).get("/api/users");
    expect(response.status).toBe(401);
  });

  it("creates a user with a valid admin token and does not return the password", async () => {
    const response = await request(app).post("/api/users").set(auth()).send({
      name: "Jane Doe", email: "jane@example.test", password: "some-long-password",
    });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ name: "Jane Doe", email: "jane@example.test" });
    expect(response.body).not.toHaveProperty("passwordHash");
  });

  it("paginates and searches user results", async () => {
    for (const name of ["Ada Lovelace", "Grace Hopper", "Ada Byron"]) {
      await request(app).post("/api/users").set(auth()).send({
        name, email: `${name.toLowerCase().replaceAll(" ", ".")}@example.test`, password: "some-long-password",
      });
    }
    const response = await request(app).get("/api/users?page=1&limit=1&search=Ada").set(auth());
    expect(response.status).toBe(200);
    expect(response.body.total).toBe(2);
    expect(response.body.users).toHaveLength(1);
  });

  it("soft-deletes users and excludes them from active results", async () => {
    const created = await request(app).post("/api/users").set(auth()).send({
      name: "Delete Me", email: "delete@example.test", password: "some-long-password",
    });
    const deleted = await request(app).delete(`/api/users/${created.body.id}`).set(auth());
    const listing = await request(app).get("/api/users").set(auth());
    expect(deleted.status).toBe(200);
    expect(listing.body.users).toHaveLength(0);
  });

  it("rejects Admin access to SuperAdmin-only deletion", async () => {
    const admin = await Admin.create({ name: "Regular Admin", email: "admin@test.local", passwordHash: "test-hash", role: "Admin" });
    const token = jwt.sign({ role: admin.role }, process.env.JWT_SECRET, { subject: admin.id, algorithm: "HS256" });
    const response = await request(app).delete("/api/users/000000000000000000000001/hard-delete")
      .set("Authorization", `Bearer ${token}`);
    expect(response.status).toBe(403);
  });

  it("allows a SuperAdmin to hard-delete a soft-deleted user", async () => {
    const created = await request(app).post("/api/users").set(auth()).send({
      name: "Purge Me", email: "purge@example.test", password: "some-long-password",
    });
    await request(app).delete(`/api/users/${created.body.id}`).set(auth());
    const purged = await request(app).delete(`/api/users/${created.body.id}/hard-delete`).set(auth());
    expect(purged.status).toBe(200);
  });

  it("allows a SuperAdmin to create and promote an Admin", async () => {
    const created = await request(app).post("/api/admins").set(auth()).send({
      name: "New Admin", email: "new-admin@example.test", password: "long-admin-password",
    });
    expect(created.status).toBe(201);
    expect(created.body.role).toBe("Admin");
    const promoted = await request(app).patch(`/api/admins/${created.body.id}/promote`).set(auth());
    expect(promoted.status).toBe(200);
    expect(promoted.body.role).toBe("SuperAdmin");
  });
});
