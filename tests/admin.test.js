import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../server.js";

describe("Admin Authentication API", () => {
  const adminPayload = {
    name: "John Admin",
    email: "john.admin@test.com",
    password: "password123",
  };

  it("should successfully register an admin and return tokens", async () => {
    const res = await request(app)
      .post("/api/admin/register")
      .set("x-admin-setup-key", process.env.ADMIN_REGISTRATION_KEY)
      .send(adminPayload);

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("accessToken");
    expect(res.body).toHaveProperty("refreshToken");
    expect(res.body.role).toBe("Admin");
  });

  it("should fail registration if email already exists", async () => {
    await request(app)
      .post("/api/admin/register")
      .set("x-admin-setup-key", process.env.ADMIN_REGISTRATION_KEY)
      .send(adminPayload);

    const res = await request(app)
      .post("/api/admin/register")
      .set("x-admin-setup-key", process.env.ADMIN_REGISTRATION_KEY)
      .send(adminPayload);

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/already exists/i);
  });

  it("should login registered admin with correct credentials", async () => {
    await request(app)
      .post("/api/admin/register")
      .set("x-admin-setup-key", process.env.ADMIN_REGISTRATION_KEY)
      .send(adminPayload);

    const res = await request(app).post("/api/admin/login").send({
      email: adminPayload.email,
      password: adminPayload.password,
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("accessToken");
    expect(res.body).toHaveProperty("refreshToken");
  });

  it("should reject login with incorrect password", async () => {
    await request(app)
      .post("/api/admin/register")
      .set("x-admin-setup-key", process.env.ADMIN_REGISTRATION_KEY)
      .send(adminPayload);

    const res = await request(app).post("/api/admin/login").send({
      email: adminPayload.email,
      password: "wrongpassword",
    });

    expect(res.status).toBe(401);
  });
});
