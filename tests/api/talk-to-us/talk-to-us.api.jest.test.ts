import request from "supertest";

import app from "../../../services/api/src/app.js";

describe("Talk To Us API", () => {
  it("rejects an empty request", async () => {
    const response = await request(app).post("/api/v1/talk-to-us").send({});

    expect(response.status).toBe(400);
  });
});
