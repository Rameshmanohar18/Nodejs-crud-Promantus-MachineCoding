import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("User CRUD API Endpoints", () => {
  let adminToken;

  beforeEach(async () => {
    // Register and get fresh admin token
    const res = await request(app)
      .post("/api/admin/register")
      .set("x-admin-setup-key", process.env.ADMIN_REGISTRATION_KEY)
      .send({
        name: "Admin User",
        email: `admin_${Date.now()}@test.com`,
        password: "password123",
      });
    adminToken = res.body.accessToken;
  });

  it("should block unauthenticated requests with 401", async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(401);
  });

  it("should create a new user with admin token", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Jane Doe",
        email: "jane@test.com",
        password: "password123",
      });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("_id");
    expect(res.body.name).toBe("Jane Doe");
  });

  it("should fetch paginated users and return source", async () => {
    // Create 2 users
    await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "User 1", email: "user1@test.com", password: "password123" });

    await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "User 2", email: "user2@test.com", password: "password123" });

    const res = await request(app)
      .get("/api/users?page=1&limit=10")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.users.length).toBe(2);
    expect(res.body.total).toBe(2);
  });

  it("should soft delete a user and exclude from active list", async () => {
    const created = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "User To Delete", email: "delete@test.com", password: "password123" });

    const userId = created.body._id;

    // Delete user
    const deleteRes = await request(app)
      .delete(`/api/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(200);

    // Verify user is not found when querying active users
    const getRes = await request(app)
      .get(`/api/users/${userId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(getRes.status).toBe(404);
  });
});
