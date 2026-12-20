
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../models/user";
import connectDB from "../config/db";

dotenv.config();

const createAdmin = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Admin account details
    const name = "ShopSphere Admin";
    const email = "admin@shopsphere.com";
    const password = process.env.ADMIN_PASSWORD;

    if (!password || password.length < 8) {
      throw new Error(
        "ADMIN_PASSWORD must be set and contain at least 8 characters."
      );
    }

    // Check whether an account with this email already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log("Admin account already exists.");
        return;
      }

      throw new Error(
        "This email already belongs to a customer account. Use a different admin email."
      );
    }

    // Hash admin password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create admin account
    await User.create({
      name,
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully!");
    console.log("Admin email:", email);
  } catch (error) {
    console.error("Admin creation failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
