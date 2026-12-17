
import { Request, Response, NextFunction } from "express";

// Check whether the logged-in user has an allowed role
export const authorizeRoles = (...roles: ("customer" | "admin")[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "Access denied. You do not have permission to perform this action.",
      });
      return;
    }

    next();
  };
};
