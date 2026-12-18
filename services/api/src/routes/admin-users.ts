import { Router } from "express";

import { authenticate, authorize } from "../middleware/index.js";
import { PERMISSIONS } from "../permissions/index.js";
import { createApiError } from "../validators/index.js";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import {
  createAdminUser,
  deleteAdminUser,
  listAdminUsers,
  updateAdminUserPassword,
  updateAdminUserRole,
} from "../auth/admin-user.service.js";

type UserRole = "admin" | "normal";

const router = Router();

function isUserRole(value: unknown): value is UserRole {
  return value === "admin" || value === "normal";
}

function getRouteId(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

router.get(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (_request, response, next) => {
    try {
      const data = await listAdminUsers();

      response.status(200).json({
        data,
      });
    } catch (error) {
      next(error);
    }
  },
);

router.post(
  "/",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    const { name, email, password, confirmPassword, role } = request.body as {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
      role?: string;
    };

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string" ||
      typeof role !== "string"
    ) {
      response
        .status(400)
        .json(
          createApiError(
            "VALIDATION_ERROR",
            "Name, email, password, confirm password, and role are required.",
          ),
        );
      return;
    }

    if (!name.trim() || !email.trim()) {
      response
        .status(400)
        .json(
          createApiError("VALIDATION_ERROR", "Name and email are required."),
        );
      return;
    }

    if (password !== confirmPassword) {
      response
        .status(400)
        .json(
          createApiError(
            "VALIDATION_ERROR",
            "Password and confirm password must match.",
          ),
        );
      return;
    }

    if (!isUserRole(role)) {
      response
        .status(400)
        .json(
          createApiError("VALIDATION_ERROR", "Role must be admin or normal."),
        );
      return;
    }

    try {
      const user = await createAdminUser({
        name,
        email,
        password,
        role,
      });

      response.status(201).json({
        data: {
          user,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  "/:id/role",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    const id = getRouteId(request.params.id);
    const { role } = request.body as {
      role?: string;
    };

    if (!id) {
      response
        .status(400)
        .json(createApiError("VALIDATION_ERROR", "User ID is required."));
      return;
    }

    if (!isUserRole(role)) {
      response
        .status(400)
        .json(
          createApiError("VALIDATION_ERROR", "Role must be admin or normal."),
        );
      return;
    }

    try {
      const user = await updateAdminUserRole(id, role);

      response.status(200).json({
        data: {
          user,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.patch(
  "/:id/password",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    const id = getRouteId(request.params.id);
    const { password, confirmPassword } = request.body as {
      password?: string;
      confirmPassword?: string;
    };

    if (!id) {
      response
        .status(400)
        .json(createApiError("VALIDATION_ERROR", "User ID is required."));
      return;
    }

    if (typeof password !== "string" || typeof confirmPassword !== "string") {
      response
        .status(400)
        .json(
          createApiError(
            "VALIDATION_ERROR",
            "Password and confirm password are required.",
          ),
        );
      return;
    }

    if (password !== confirmPassword) {
      response
        .status(400)
        .json(
          createApiError(
            "VALIDATION_ERROR",
            "Password and confirm password must match.",
          ),
        );
      return;
    }

    try {
      await updateAdminUserPassword(id, password);

      response.status(200).json({
        data: {
          success: true,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

router.delete(
  "/:id",
  authenticate,
  authorize(PERMISSIONS.ADMIN),
  async (request, response, next) => {
    const id = getRouteId(request.params.id);
    const actorId = (request as AuthenticatedRequest).user?.id;

    if (!id) {
      response
        .status(400)
        .json(createApiError("VALIDATION_ERROR", "User ID is required."));
      return;
    }

    if (actorId === id) {
      response
        .status(403)
        .json(
          createApiError(
            "FORBIDDEN",
            "You cannot delete your own account.",
          ),
        );
      return;
    }

    try {
      await deleteAdminUser(id);

      response.status(200).json({
        data: {
          success: true,
        },
      });
    } catch (error) {
      next(error);
    }
  },
);

export default router;
