import { Router } from "express";
import upload from "../middleware/uploadMiddleware";
import { uploadProductImage } from "../controllers/uploadController";
import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

router.post(
  "/product-image",
  protect,
  authorizeRoles("admin"),
  upload.single("image"),
  uploadProductImage
);

export default router;