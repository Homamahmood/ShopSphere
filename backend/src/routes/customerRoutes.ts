import { Router } from "express";
import { getCustomers } from "../controllers/customerController";
import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// Admin-only customer management
router.get("/", protect, authorizeRoles("admin"), getCustomers);

export default router;