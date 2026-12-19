
import { Request, Response } from "express";
import mongoose from "mongoose";
import Coupon from "../models/coupon";

// CREATE COUPON (Admin only)
export const createCoupon = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const adminId = req.user?.userId;

    const {
      code,
      discountType,
      discountValue,
      expiryDate,
      usageLimit,
      minOrderAmount = 0,
      maxDiscountAmount,
    } = req.body;

    if (!adminId) {
      res.status(401).json({
        success: false,
        message: "Admin authentication required.",
      });
      return;
    }

    // Validate coupon code
    if (
      typeof code !== "string" ||
      !/^[a-zA-Z0-9_-]{3,30}$/.test(code.trim())
    ) {
      res.status(400).json({
        success: false,
        message: "Coupon code must contain 3 to 30 letters, numbers, hyphens or underscores.",
      });
      return;
    }

    // Validate discount type
    if (!["percentage", "fixed"].includes(discountType)) {
      res.status(400).json({
        success: false,
        message: "Discount type must be percentage or fixed.",
      });
      return;
    }

    // Validate discount value
    if (
      typeof discountValue !== "number" ||
      !Number.isFinite(discountValue) ||
      discountValue <= 0 ||
      (discountType === "percentage" && discountValue > 100)
    ) {
      res.status(400).json({
        success: false,
        message: "Provide a valid discount value. Percentage discounts cannot exceed 100.",
      });
      return;
    }

    // Validate expiry date
    const parsedExpiryDate = new Date(expiryDate);

    if (
      !expiryDate ||
      !Number.isFinite(parsedExpiryDate.getTime()) ||
      parsedExpiryDate <= new Date()
    ) {
      res.status(400).json({
        success: false,
        message: "Coupon expiry date must be a valid future date.",
      });
      return;
    }

    // Validate usage limit
    if (
      !Number.isInteger(usageLimit) ||
      usageLimit < 1
    ) {
      res.status(400).json({
        success: false,
        message: "Usage limit must be a positive whole number.",
      });
      return;
    }

    // Validate minimum order amount
    if (
      typeof minOrderAmount !== "number" ||
      !Number.isFinite(minOrderAmount) ||
      minOrderAmount < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Minimum order amount must be a non-negative number.",
      });
      return;
    }

    // Maximum discount is optional and applies only to percentage coupons
    if (
      maxDiscountAmount !== undefined &&
      (
        discountType !== "percentage" ||
        typeof maxDiscountAmount !== "number" ||
        !Number.isFinite(maxDiscountAmount) ||
        maxDiscountAmount <= 0
      )
    ) {
      res.status(400).json({
        success: false,
        message: "Maximum discount must be a positive amount and can only be used with percentage coupons.",
      });
      return;
    }

    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      discountType,
      discountValue,
      expiryDate: parsedExpiryDate,
      usageLimit,
      minOrderAmount,
      maxDiscountAmount,
      createdBy: new mongoose.Types.ObjectId(adminId),
    });

    res.status(201).json({
      success: true,
      message: "Coupon created successfully!",
      coupon,
    });
  } catch (error) {
    console.error("Create coupon error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "This coupon code already exists.",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Server error while creating coupon.",
    });
  }
};

// GET ALL COUPONS (Admin only)
export const getCoupons = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const coupons = await Coupon.find()
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: coupons.length,
      coupons,
    });
  } catch (error) {
    console.error("Get coupons error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching coupons.",
    });
  }
};

// UPDATE COUPON (Admin only)
export const updateCoupon = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid coupon ID.",
      });
      return;
    }

    const coupon = await Coupon.findById(id);

    if (!coupon) {
      res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
      return;
    }

    const {
      code,
      discountType,
      discountValue,
      expiryDate,
      usageLimit,
      minOrderAmount,
      maxDiscountAmount,
    } = req.body;

    if (code !== undefined) {
      if (
        typeof code !== "string" ||
        !/^[a-zA-Z0-9_-]{3,30}$/.test(code.trim())
      ) {
        res.status(400).json({
          success: false,
          message: "Coupon code must contain 3 to 30 valid characters.",
        });
        return;
      }

      coupon.code = code.trim().toUpperCase();
    }

    if (discountType !== undefined) {
      if (!["percentage", "fixed"].includes(discountType)) {
        res.status(400).json({
          success: false,
          message: "Discount type must be percentage or fixed.",
        });
        return;
      }

      coupon.discountType = discountType;
    }

    if (discountValue !== undefined) {
      if (
        typeof discountValue !== "number" ||
        !Number.isFinite(discountValue) ||
        discountValue <= 0
      ) {
        res.status(400).json({
          success: false,
          message: "Discount value must be greater than zero.",
        });
        return;
      }

      coupon.discountValue = discountValue;
    }

    if (
      coupon.discountType === "percentage" &&
      coupon.discountValue > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Percentage discount cannot exceed 100.",
      });
      return;
    }

    if (expiryDate !== undefined) {
      const parsedDate = new Date(expiryDate);

      if (
        !Number.isFinite(parsedDate.getTime()) ||
        parsedDate <= new Date()
      ) {
        res.status(400).json({
          success: false,
          message: "Expiry date must be a valid future date.",
        });
        return;
      }

      coupon.expiryDate = parsedDate;
    }

    if (usageLimit !== undefined) {
      if (
        !Number.isInteger(usageLimit) ||
        usageLimit < coupon.usedCount
      ) {
        res.status(400).json({
          success: false,
          message: "Usage limit must be a whole number and cannot be less than the number of times already used.",
        });
        return;
      }

      coupon.usageLimit = usageLimit;
    }

    if (minOrderAmount !== undefined) {
      if (
        typeof minOrderAmount !== "number" ||
        !Number.isFinite(minOrderAmount) ||
        minOrderAmount < 0
      ) {
        res.status(400).json({
          success: false,
          message: "Minimum order amount must be a non-negative number.",
        });
        return;
      }

      coupon.minOrderAmount = minOrderAmount;
    }

    if (maxDiscountAmount !== undefined) {
      if (
        coupon.discountType !== "percentage" ||
        typeof maxDiscountAmount !== "number" ||
        !Number.isFinite(maxDiscountAmount) ||
        maxDiscountAmount <= 0
      ) {
        res.status(400).json({
          success: false,
          message: "Maximum discount must be a positive amount for percentage coupons.",
        });
        return;
      }

      coupon.maxDiscountAmount = maxDiscountAmount;
    }

    await coupon.save();

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully!",
      coupon,
    });
  } catch (error) {
    console.error("Update coupon error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      res.status(409).json({
        success: false,
        message: "This coupon code already exists.",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Server error while updating coupon.",
    });
  }
};

// DEACTIVATE COUPON (Admin only)
export const deactivateCoupon = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid coupon ID.",
      });
      return;
    }

    const coupon = await Coupon.findById(id);

    if (!coupon) {
      res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
      return;
    }

    if (!coupon.isActive) {
      res.status(400).json({
        success: false,
        message: "Coupon is already deactivated.",
      });
      return;
    }

    coupon.isActive = false;
    await coupon.save();

    res.status(200).json({
      success: true,
      message: "Coupon deactivated successfully!",
      coupon,
    });
  } catch (error) {
    console.error("Deactivate coupon error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while deactivating coupon.",
    });
  }
};
