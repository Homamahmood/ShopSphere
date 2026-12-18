
import { Request, Response } from "express";
import mongoose from "mongoose";
import Product from "../models/product";

// CREATE PRODUCT (Admin only)
export const createProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, description, price, category, stock, images } = req.body;

    // Validate required fields
    if (
      !name ||
      !description ||
      price === undefined ||
      !category
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide name, description, price and category.",
      });
      return;
    }

    if (
      typeof name !== "string" ||
      typeof description !== "string" ||
      typeof category !== "string" ||
      !name.trim() ||
      !description.trim() ||
      !category.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Product name, description and category must be valid text.",
      });
      return;
    }

    if (
      typeof price !== "number" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number.",
      });
      return;
    }

    if (
      stock !== undefined &&
      (!Number.isInteger(stock) || stock < 0)
    ) {
      res.status(400).json({
        success: false,
        message: "Stock must be a non-negative whole number.",
      });
      return;
    }

    if (
      images !== undefined &&
      (!Array.isArray(images) ||
        !images.every((image: unknown) => typeof image === "string"))
    ) {
      res.status(400).json({
        success: false,
        message: "Images must be an array of image URLs.",
      });
      return;
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      price,
      category: category.trim(),
      stock: stock ?? 0,
      images: images ?? [],
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully!",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while creating product.",
    });
  }
};

// GET ALL PRODUCTS (Public)
export const getProducts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get products error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching products.",
    });
  }
};

// GET SINGLE PRODUCT (Public)
export const getProductById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
      return;
    }

    const product = await Product.findById(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    console.error("Get product error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching product.",
    });
  }
};

// UPDATE PRODUCT (Admin only)
export const updateProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
      return;
    }

    const product = await Product.findById(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found.",
      });
      return;
    }

    const { name, description, price, category, stock, images } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        res.status(400).json({
          success: false,
          message: "Product name must be valid text.",
        });
        return;
      }
      product.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        res.status(400).json({
          success: false,
          message: "Description must be valid text.",
        });
        return;
      }
      product.description = description.trim();
    }

    if (price !== undefined) {
      if (
        typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        res.status(400).json({
          success: false,
          message: "Price must be a valid non-negative number.",
        });
        return;
      }
      product.price = price;
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        res.status(400).json({
          success: false,
          message: "Category must be valid text.",
        });
        return;
      }
      product.category = category.trim();
    }

    if (stock !== undefined) {
      if (!Number.isInteger(stock) || stock < 0) {
        res.status(400).json({
          success: false,
          message: "Stock must be a non-negative whole number.",
        });
        return;
      }
      product.stock = stock;
    }

    if (images !== undefined) {
      if (
        !Array.isArray(images) ||
        !images.every((image: unknown) => typeof image === "string")
      ) {
        res.status(400).json({
          success: false,
          message: "Images must be an array of image URLs.",
        });
        return;
      }
      product.images = images;
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: "Product updated successfully!",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while updating product.",
    });
  }
};

// DELETE PRODUCT (Admin only)
export const deleteProduct = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
      return;
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: "Product not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully!",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while deleting product.",
    });
  }
};

const LOW_STOCK_LIMIT = 5;

// GET LOW-STOCK PRODUCTS (Admin only)
export const getLowStockProducts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const products = await Product.find({
      stock: { $lte: LOW_STOCK_LIMIT },
    }).sort({ stock: 1 });

    res.status(200).json({
      success: true,
      message: "Low-stock products retrieved successfully.",
      threshold: LOW_STOCK_LIMIT,
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("Get low-stock products error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching low-stock products.",
    });
  }
};

