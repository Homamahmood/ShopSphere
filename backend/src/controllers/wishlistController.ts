import { Request, Response } from "express";
import mongoose from "mongoose";
import Wishlist from "../models/wishlist";
import Product from "../models/product";

// GET CUSTOMER WISHLIST
export const getWishlist = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to view your wishlist.",
      });
      return;
    }

    let wishlist = await Wishlist.findOne({ user: userId })
      .populate("products", "name description price category stock images averageRating numReviews");

    if (!wishlist) {
      wishlist = await Wishlist.create({
        user: userId,
        products: [],
      });
    }

    res.status(200).json({
      success: true,
      wishlist,
    });
  } catch (error) {
    console.error("Get wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching wishlist.",
    });
  }
};

// ADD PRODUCT TO WISHLIST
export const addToWishlist = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.body;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to use your wishlist.",
      });
      return;
    }

    if (!mongoose.isValidObjectId(productId)) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
      return;
    }

    const product = await Product.findById(productId);

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found.",
      });
      return;
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { user: userId },
      { $addToSet: { products: product._id } },
      { upsert: true, returnDocument: "after" }
    ).populate(
      "products",
      "name description price category stock images averageRating numReviews"
    );

    res.status(200).json({
      success: true,
      message: "Product added to wishlist successfully!",
      wishlist,
    });
  } catch (error) {
    console.error("Add to wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while adding product to wishlist.",
    });
  }
};

// REMOVE PRODUCT FROM WISHLIST
export const removeFromWishlist = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
   const productId = String(req.params.productId);

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to modify your wishlist.",
      });
      return;
    }

    if (!mongoose.isValidObjectId(productId)) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
      return;
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { user: userId },
      { $pull: { products: new mongoose.Types.ObjectId(productId) } },
      { returnDocument: "after" }
    ).populate(
      "products",
      "name description price category stock images averageRating numReviews"
    );

    if (!wishlist) {
      res.status(404).json({
        success: false,
        message: "Wishlist not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully!",
      wishlist,
    });
  } catch (error) {
    console.error("Remove from wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while removing product.",
    });
  }
};

// CLEAR ENTIRE WISHLIST
export const clearWishlist = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to clear your wishlist.",
      });
      return;
    }

    const wishlist = await Wishlist.findOneAndUpdate(
      { user: userId },
      { $set: { products: [] } },
      { returnDocument: "after" }
    );

    res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully!",
      wishlist,
    });
  } catch (error) {
    console.error("Clear wishlist error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while clearing wishlist.",
    });
  }
};