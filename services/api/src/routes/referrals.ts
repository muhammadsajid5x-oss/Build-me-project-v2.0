import { Router } from "express";

import { createReferral } from "../services/referral.js";
import {
  createValidationError,
  validateCreateReferral,
} from "../validators/index.js";

const router = Router();

router.post("/", async (request, response, next) => {
  const result = validateCreateReferral(request.body);

  if (!result.success) {
    response.status(400).json(createValidationError(result.errors));
    return;
  }

  try {
    const created = await createReferral(result.data);

    response.status(201).json({
      data: {
        id: created.id,
        name: created.name,
        email: created.email,
        createdAt: created.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
