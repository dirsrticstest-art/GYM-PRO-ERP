import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { AppError } from "../utils/AppError";
import { prisma } from "../config/database";

export interface JwtPayload {
  userId: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required", 401);
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
    req.user = decoded;
    next();
  } catch {
    throw new AppError("Invalid or expired token", 401);
  }
};

export const authorize = (...roles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }
    if (!roles.includes(req.user.role)) {
      throw new AppError(
        `Access denied. Required role: ${roles.join(" or ")}`,
        403,
      );
    }
    next();
  };
};

export const checkPermission = (resource: string, action: string) => {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    const role = await prisma.role.findUnique({
      where: { name: req.user.role },
      include: {
        permissions: {
          where: { resource, action },
        },
      },
    });

    if (!role) {
      throw new AppError("Role not found", 403);
    }

    const hasExact = role.permissions.length > 0;
    const hasManage = !hasExact
      ? await prisma.permission.findFirst({
          where: { roleId: role.id, resource, action: "manage" },
        })
      : null;

    if (!hasExact && !hasManage) {
      throw new AppError(`Permission denied: ${action} ${resource}`, 403);
    }

    next();
  };
};
