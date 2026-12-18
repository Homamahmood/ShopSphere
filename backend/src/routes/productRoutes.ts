
import { Router } from "express";

import {
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getLowStockProducts,
} from "../controllers/productController";

import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// PUBLIC ROUTES

// Get all products
router.get("/", getProducts);

// ADMIN: View low-stock products
router.get(
  "/admin/low-stock",
  protect,
  authorizeRoles("admin"),
  getLowStockProducts
);

// Get a single product
router.get("/:id", getProductById);


// ADMIN-ONLY ROUTES

// Create a product
router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  createProduct
);

// Update a product
router.put(
  "/:id",
  protect,
  authorizeRoles("admin"),
  updateProduct
);

// Delete a product
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  deleteProduct
);

export default router;
