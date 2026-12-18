
import { Router } from "express";

import {
  placeOrder,
  getMyOrders,
  getMyOrderById,
  requestOrderCancellation,
  getPendingCancellationRequests,
  reviewCancellationRequest,
} from "../controllers/orderController";

import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// Every order route requires login
router.use(protect);

// ADMIN ROUTES

// View pending cancellation requests
router.get(
  "/admin/cancellations",
  authorizeRoles("admin"),
  getPendingCancellationRequests
);

// Approve or reject a cancellation request
router.patch(
  "/admin/cancellations/:id/review",
  authorizeRoles("admin"),
  reviewCancellationRequest
);

// CUSTOMER ROUTES

// Place an order
router.post("/", authorizeRoles("customer"), placeOrder);

// View customer order history
router.get("/", authorizeRoles("customer"), getMyOrders);

// Request order cancellation
router.post(
  "/:id/cancel",
  authorizeRoles("customer"),
  requestOrderCancellation
);

// View one customer's order
router.get("/:id", authorizeRoles("customer"), getMyOrderById);

export default router;
