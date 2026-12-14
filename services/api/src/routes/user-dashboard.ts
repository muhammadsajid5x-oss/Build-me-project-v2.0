import { Router } from "express";

import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";
import { getUserDashboard } from "../services/user-dashboard.js";
import { createApiError } from "../validators/index.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.AUTHENTICATED),
  async (request: AuthenticatedRequest, response, next) => {
    const userId = request.user?.id;

    if (!userId) {
      response
        .status(401)
        .json(createApiError("UNAUTHORIZED", "Authentication is required."));
      return;
    }

    try {
      const dashboard = await getUserDashboard(userId);

      response.status(200).json({
        data: dashboard,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
