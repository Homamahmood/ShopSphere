import { Router } from "express";
import {
  getProductReviews,
  createOrUpdateReview,
} from "../controllers/reviewController";
import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// Public: view product reviews
router.get("/:productId", getProductReviews);

// Protected: customers can submit or update reviews
router.post(
  "/:productId",
  protect,
  authorizeRoles("customer"),
  createOrUpdateReview
);

export default router;