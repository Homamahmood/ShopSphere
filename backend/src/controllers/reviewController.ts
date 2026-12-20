import { Request, Response } from "express";
import mongoose from "mongoose";
import Review from "../models/review";
import Product from "../models/product";
import Order from "../models/order";

// Get all reviews for a product
export const getProductReviews = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const productId = String(req.params.productId);

    if (!mongoose.isValidObjectId(productId)) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
      return;
    }

    const reviews = await Review.find({ product: productId })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Get reviews error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to retrieve reviews",
    });
  }
};

// Add or update a product review
export const createOrUpdateReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.params;
    const { rating, comment } = req.body;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in first",
      });
      return;
    }

    if (
      !mongoose.isValidObjectId(productId) ||
      !mongoose.isValidObjectId(userId)
    ) {
      res.status(400).json({
        success: false,
        message: "Invalid product or user ID",
      });
      return;
    }

    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5 ||
      typeof comment !== "string" ||
      comment.trim().length < 3 ||
      comment.trim().length > 1000
    ) {
      res.status(400).json({
        success: false,
        message: "Provide a rating from 1 to 5 and a comment of 3–1000 characters",
      });
      return;
    }

    const product = await Product.findById(productId);

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found",
      });
      return;
    }

    // Only customers with a delivered order can review the product
    const deliveredOrder = await Order.findOne({
      user: userId,
      orderStatus: "delivered",
      "items.product": productId,
    });

    if (!deliveredOrder) {
      res.status(403).json({
        success: false,
        message: "You can review this product after it has been delivered",
      });
      return;
    }

    await Review.findOneAndUpdate(
      { user: userId, product: productId },
      {
        $set: {
          rating,
          comment: comment.trim(),
        },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
      }
    );

    // Recalculate product rating
    const ratingStats = await Review.aggregate([
      {
        $match: {
product: new mongoose.Types.ObjectId(String(productId)),        },
      },
      {
        $group: {
          _id: "$product",
          averageRating: { $avg: "$rating" },
          numReviews: { $sum: 1 },
        },
      },
    ]);

    product.averageRating = ratingStats[0]?.averageRating ?? 0;
    product.numReviews = ratingStats[0]?.numReviews ?? 0;

    await product.save();

    res.status(200).json({
      success: true,
      message: "Review submitted successfully",
      review: await Review.findOne({
        user: userId,
        product: productId,
      }).populate("user", "name"),
      averageRating: product.averageRating,
      numReviews: product.numReviews,
    });
  } catch (error) {
    console.error("Submit review error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to submit review",
    });
  }
};