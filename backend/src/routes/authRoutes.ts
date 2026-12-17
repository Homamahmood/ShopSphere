
import { Router } from "express";
import {
  registerUser,
  loginUser,
} from "../controllers/authController";
import { protect } from "../middleware/authMiddleware";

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

export default router;
