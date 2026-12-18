import { Router } from "express";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";
import { getDashboardOverview } from "../services/dashboard-overview.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (_request, response, next) => {
    try {
      const overview = await getDashboardOverview();

      response.status(200).json({
        data: overview,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
