
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

interface AuthPayload extends JwtPayload {
  userId: string;
  role: "customer" | "admin";
}

// Add user information to Express Request
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}

// Verify JWT token
export const protect = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    // 1. Get authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Access denied. Please log in.",
      });
      return;
    }

    // 2. Extract token
    const token = authHeader.split(" ")[1];

    // 3. Check JWT secret
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      res.status(500).json({
        success: false,
        message: "Server authentication configuration error",
      });
      return;
    }

    // 4. Verify token
    const decoded = jwt.verify(token, jwtSecret) as AuthPayload;

    if (
      typeof decoded.userId !== "string" ||
      !["customer", "admin"].includes(decoded.role)
    ) {
      res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
      return;
    }

    // 5. Attach authenticated user to request
    req.user = decoded;

    // 6. Continue to the protected route
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please log in again.",
    });
  }
};
