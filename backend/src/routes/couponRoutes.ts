
import { Router } from "express";

import {
  createCoupon,
  getCoupons,
  updateCoupon,
  deactivateCoupon,
} from "../controllers/couponController";

import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// All coupon management routes require Admin authentication
router.use(protect, authorizeRoles("admin"));

// Create a coupon
router.post("/", createCoupon);

// View all coupons
router.get("/", getCoupons);

// Update a coupon
router.put("/:id", updateCoupon);

// Deactivate a coupon
router.patch("/:id/deactivate", deactivateCoupon);

export default router;
