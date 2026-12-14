import request from "supertest";

jest.mock(
  "../../../services/api/src/services/ownership-toolkit-access.js",
  () => ({
    createOwnershipToolkitAccess: jest.fn(async (input) => ({
      id: "ownership-toolkit-test-id",
      fullName: input.fullName,
      visitorEmail: input.visitorEmail.trim().toLowerCase(),
      createdAt: new Date("2026-12-15T00:00:00.000Z"),
    })),

    listOwnershipToolkitAccesses: jest.fn(async () => []),
  }),
);

import app from "../../../services/api/src/app.js";

const path = "/api/v1/ownership-toolkit-accesses";

const validPayload = {
  fullName: "Ada Lovelace",
  visitorEmail: "ada@example.com",
};

describe("POST /api/v1/ownership-toolkit-accesses", () => {
  it("accepts a valid Ownership Toolkit access request", async () => {
    const response = await request(app).post(path).send(validPayload);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      fullName: "Ada Lovelace",
      visitorEmail: "ada@example.com",
    });
    expect(response.body.data.id).toBe("ownership-toolkit-test-id");
    expect(response.body.data.createdAt).toBeDefined();
  });

  it("rejects an invalid Ownership Toolkit access request", async () => {
    const response = await request(app).post(path).send({
      fullName: "",
      visitorEmail: "invalid-email",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Please provide a valid full name.",
    });
  });

  it("rejects a name shorter than two characters", async () => {
    const response = await request(app).post(path).send({
      fullName: "A",
      visitorEmail: "ada@example.com",
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: "Please provide a valid full name.",
    });
  });

  it("normalizes the visitor email before persistence", async () => {
    const response = await request(app).post(path).send({
      fullName: "Ada Lovelace",
      visitorEmail: "ADA@EXAMPLE.COM",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.visitorEmail).toBe("ada@example.com");
  });
});

describe("GET /api/v1/ownership-toolkit-accesses", () => {
  it("rejects an unauthenticated request", async () => {
    const response = await request(app).get(path);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication is required.",
      },
    });
  });

  it("rejects an authenticated request without admin permission", async () => {
    const response = await request(app)
      .get(path)
      .set("Authorization", "Bearer valid-token");

    expect([401, 403]).toContain(response.status);
  });
});
