import { describe, expect, it } from "vitest";

import { validateCreateTalkToUs } from "../../src/validators/talk-to-us.js";

describe("Talk To Us validator", () => {
  const baseRequest = {
    name: "Test User",
    email: "test@example.com",
    audience: "founder",
    serviceContext: "Deliver My Project",
  };

  it("accepts a valid message request", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "message",
      subject: "Project discussion",
      message: "I would like to discuss my project.",
    });

    expect(result.success).toBe(true);
  });

  it("accepts a valid call request", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "call",
      callReason: "Project discussion",
      callNotes: "I would like to discuss project delivery.",
    });

    expect(result.success).toBe(true);
  });

  it("accepts a valid WhatsApp request", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "whatsapp",
      whatsappMessage: "I would like to discuss my project.",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an invalid channel", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "email",
      subject: "Test subject",
      message: "This is a valid test message.",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid audience", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "message",
      audience: "individual",
      subject: "Test subject",
      message: "This is a valid test message.",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "message",
      email: "invalid-email",
      subject: "Test subject",
      message: "This is a valid test message.",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty message", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "message",
      subject: "Test subject",
      message: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a short message", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "message",
      subject: "Test subject",
      message: "short",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty request body", () => {
    const result = validateCreateTalkToUs(null);

    expect(result.success).toBe(false);
  });

  it("rejects an array request body", () => {
    const result = validateCreateTalkToUs([]);

    expect(result.success).toBe(false);
  });

  it("sanitizes accepted text values", () => {
    const result = validateCreateTalkToUs({
      ...baseRequest,
      channel: "message",
      name: "  Test User  ",
      email: "  test@example.com  ",
      serviceContext: "  Deliver My Project  ",
      subject: "  Project discussion  ",
      message: "  I would like to discuss my project.  ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.name).toBe("Test User");
      expect(result.data.email).toBe("test@example.com");
      expect(result.data.serviceContext).toBe("Deliver My Project");
      expect(result.data.subject).toBe("Project discussion");
      expect(result.data.message).toBe("I would like to discuss my project.");
    }
  });
});
