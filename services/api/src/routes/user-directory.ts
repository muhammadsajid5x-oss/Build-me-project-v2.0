import { Router } from "express";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";
import { listAdminUsers } from "../auth/admin-user.service.js";

const router = Router();

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.AUTHENTICATED),
  async (_request, response, next) => {
    try {
      const { summary, users } = await listAdminUsers();

      response.status(200).json({
        data: {
          total: summary.total,
          users: users.map(({ id, name, createdAt }) => ({
            id,
            name,
            createdAt,
          })),
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
