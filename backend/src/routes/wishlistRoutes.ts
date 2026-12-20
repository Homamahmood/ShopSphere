import { Router } from "express";

import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  clearWishlist,
} from "../controllers/wishlistController";

import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

router.use(protect);
router.use(authorizeRoles("customer"));

router.get("/", getWishlist);
router.post("/", addToWishlist);
router.delete("/clear", clearWishlist);
router.delete("/:productId", removeFromWishlist);

export default router;