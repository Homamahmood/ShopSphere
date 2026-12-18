
import { Router } from "express";

import {
  addToCart,
  getCart,
  updateCartItem,
  removeFromCart,
  clearCart,
} from "../controllers/cartController";

import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// All cart routes require an authenticated customer
router.use(protect, authorizeRoles("customer"));

// View customer's cart
router.get("/", getCart);

// Add product to cart
router.post("/", addToCart);

// Clear entire cart
// Keep this before /:productId
router.delete("/clear", clearCart);

// Update product quantity
router.put("/:productId", updateCartItem);

// Remove product from cart
router.delete("/:productId", removeFromCart);

export default router;
