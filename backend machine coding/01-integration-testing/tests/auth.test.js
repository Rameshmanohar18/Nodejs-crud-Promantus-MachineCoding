import request from "supertest";
import app from "../../src/app.js";

describe("Admin authentication API", () => {
  const credentials = { email: "superadmin@test.local", password: "test-password-123" };

  it("logs in and returns short-lived access and refresh tokens", async () => {
    const response = await request(app).post("/api/auth/login").send(credentials);
    expect(response.status).toBe(200);
    expect(response.body.accessToken).toBeTruthy();
    expect(response.body.refreshToken).toBeTruthy();
  });

  it("rejects an invalid password", async () => {
    const response = await request(app).post("/api/auth/login").send({ ...credentials, password: "incorrect-password" });
    expect(response.status).toBe(401);
  });

  it("rotates refresh tokens and rejects reuse of the old token", async () => {
    const login = await request(app).post("/api/auth/login").send(credentials);
    const refreshed = await request(app).post("/api/auth/refresh").send({ refreshToken: login.body.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.refreshToken).not.toBe(login.body.refreshToken);

    const reused = await request(app).post("/api/auth/refresh").send({ refreshToken: login.body.refreshToken });
    expect(reused.status).toBe(401);
  });
});
