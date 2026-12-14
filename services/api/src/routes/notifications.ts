import { Router } from "express";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";
import { listNotifications } from "../services/notifications.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (_request, response, next) => {
    try {
      const notifications = await listNotifications();

      response.status(200).json({
        data: notifications,
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
