
import { Router } from "express";
import {
  registerUser,
  loginUser,
} from "../controllers/authController";
import { protect } from "../middleware/authMiddleware";
import { authorizeRoles } from "../middleware/authorizeRoles";

const router = Router();

// Customer registration
router.post("/register", registerUser);

// Customer login
router.post("/login", loginUser);

// Protected customer profile
router.get("/profile", protect, (req, res) => {
  res.status(200).json({
    success: true,
    message: "You accessed a protected route!",
    user: req.user,
  });
});

// Protected admin-only route
router.get(
  "/admin",
  protect,
  authorizeRoles("admin"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome Admin! You have access to this route.",
      user: req.user,
    });
  }
);

export default router;
