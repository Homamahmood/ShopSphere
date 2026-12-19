
import { Router } from "express";

import {
  getAnalyticsOverview,
  getSalesReport,
  getBestSellingProducts,
  getOrderStatistics,
} from "../controllers/analyticsController";

import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// All analytics routes require Admin authentication
router.use(protect, authorizeRoles("admin"));

// Get overall dashboard analytics
router.get("/overview", getAnalyticsOverview);

// Get date-wise sales report
router.get("/sales", getSalesReport);

// Get best-selling products
router.get("/best-selling-products", getBestSellingProducts);

// Get order statistics
router.get("/orders", getOrderStatistics);

export default router;
