import { Router } from "express";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";
import {
  createTalkToUsRequest,
  listTalkToUsRequests,
} from "../services/talk-to-us.js";

import {
  createValidationError,
  validateCreateTalkToUs,
} from "../validators/index.js";

const router = Router();

/**
 * Administrator-only Talk To Us listing.
 */
router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (_request, response, next) => {
    try {
      const requests = await listTalkToUsRequests();

      response.json({
        data: requests,
      });
    } catch (error) {
      next(error);
    }
  },
);

/**
 * Public Talk To Us submission.
 *
 * No authentication is required because visitors need to be
 * able to contact Cup&Commit.
 */
router.post("/", async (request, response, next) => {
  const result = validateCreateTalkToUs(request.body);

  if (!result.success) {
    response.status(400).json(createValidationError(result.errors));

    return;
  }

  try {
    const created = await createTalkToUsRequest(result.data);

    response.status(201).json({
      data: {
        referenceId: created.referenceId,
        channel: created.channel,
        createdAt: created.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
});

export default router;
