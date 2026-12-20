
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

    if (!name || !description || price === undefined || !category) {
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

    if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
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

// GET ALL PRODUCTS (Public) - Search, Filter, Sort and Pagination
export const getProducts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Number(req.query.page ?? 1);
    const limit = Number(req.query.limit ?? 12);
    const search = String(req.query.search ?? "").trim();
    const category = String(req.query.category ?? "").trim();
    const sortBy = String(req.query.sort ?? "newest");

    // Validate pagination
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      res.status(400).json({
        success: false,
        message: "Page must be positive and limit must be between 1 and 100.",
      });
      return;
    }

    // Build product filter
    const filter: Record<string, unknown> = {};

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    if (category && category.toLowerCase() !== "all") {
      const escapedCategory = category.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.category = {
        $regex: `^${escapedCategory}$`,
        $options: "i",
      };
    }

    // Sorting options
    const sortOptions: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 },
    };

    const sort = sortOptions[sortBy];

    if (!sort) {
      res.status(400).json({
        success: false,
        message: "Invalid sort option.",
      });
      return;
    }

    const skip = (page - 1) * limit;

    // Fetch products and total count together
    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: products.length,
      totalProducts,
      totalPages: Math.ceil(totalProducts / limit),
      currentPage: page,
      limit,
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
