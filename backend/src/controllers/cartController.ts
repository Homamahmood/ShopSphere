
import { Request, Response } from "express";
import mongoose from "mongoose";
import Cart from "../models/cart";
import Product from "../models/product";

// Structure of a populated cart product
type PopulatedCartItem = {
  product: {
    _id: unknown;
    name: string;
    description: string;
    price: number;
    category: string;
    stock: number;
    images: string[];
  } | null;
  quantity: number;
};

// Get cart with product details and calculated totals
const getCartSummary = async (userId: string) => {
  const cart = await Cart.findOne({ user: userId })
    .populate("items.product", "name description price category stock images")
    .lean();

  if (!cart) {
    return {
      items: [],
      totalItems: 0,
      totalPrice: 0,
    };
  }

  const items = (cart.items as unknown as PopulatedCartItem[])
    .filter((item) => item.product !== null);

  const totalItems = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const totalPrice = items.reduce(
    (total, item) => total + (item.product?.price ?? 0) * item.quantity,
    0
  );

  return {
    ...cart,
    items,
    totalItems,
    totalPrice,
  };
};

// ADD PRODUCT TO CART
export const addToCart = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId, quantity = 1 } = req.body;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to use your cart.",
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

    if (!Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number.",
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

    if (product.stock < quantity) {
      res.status(400).json({
        success: false,
        message: "Insufficient stock available.",
      });
      return;
    }

    let cart = await Cart.findOne({ user: userId });

    if (!cart) {
      cart = new Cart({
        user: userId,
        items: [{ product: product._id, quantity }],
      });
    } else {
      const existingItem = cart.items.find(
        (item) => item.product.toString() === productId
      );

      if (existingItem) {
        if (existingItem.quantity + quantity > product.stock) {
          res.status(400).json({
            success: false,
            message: "Requested quantity exceeds available stock.",
          });
          return;
        }

        existingItem.quantity += quantity;
      } else {
        cart.items.push({
          product: product._id,
          quantity,
        });
      }
    }

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully!",
      cart: await getCartSummary(userId),
    });
  } catch (error) {
    console.error("Add to cart error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while adding product to cart.",
    });
  }
};

// GET CUSTOMER CART
export const getCart = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to view your cart.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      cart: await getCartSummary(userId),
    });
  } catch (error) {
    console.error("Get cart error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching cart.",
    });
  }
};

// UPDATE PRODUCT QUANTITY
export const updateCartItem = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.params;
    const { quantity } = req.body;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to update your cart.",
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

    if (!Number.isInteger(quantity) || quantity < 1) {
      res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number.",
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

    if (quantity > product.stock) {
      res.status(400).json({
        success: false,
        message: "Requested quantity exceeds available stock.",
      });
      return;
    }

    const cart = await Cart.findOne({ user: userId });

    if (!cart) {
      res.status(404).json({
        success: false,
        message: "Cart not found.",
      });
      return;
    }

    const item = cart.items.find(
      (item) => item.product.toString() === productId
    );

    if (!item) {
      res.status(404).json({
        success: false,
        message: "Product not found in cart.",
      });
      return;
    }

    item.quantity = quantity;

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart quantity updated successfully!",
      cart: await getCartSummary(userId),
    });
  } catch (error) {
    console.error("Update cart error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while updating cart.",
    });
  }
};

// REMOVE PRODUCT FROM CART
export const removeFromCart = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { productId } = req.params;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to modify your cart.",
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

    const cart = await Cart.findOne({ user: userId });

    if (!cart) {
      res.status(404).json({
        success: false,
        message: "Cart not found.",
      });
      return;
    }

    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );

    if (itemIndex === -1) {
      res.status(404).json({
        success: false,
        message: "Product not found in cart.",
      });
      return;
    }

    cart.items.splice(itemIndex, 1);

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Product removed from cart successfully!",
      cart: await getCartSummary(userId),
    });
  } catch (error) {
    console.error("Remove from cart error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while removing product.",
    });
  }
};

// CLEAR ENTIRE CART
export const clearCart = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to clear your cart.",
      });
      return;
    }

    const cart = await Cart.findOne({ user: userId });

    if (!cart) {
      res.status(200).json({
        success: true,
        message: "Cart is already empty.",
      });
      return;
    }

    cart.items = [];

    await cart.save();

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully!",
      cart: await getCartSummary(userId),
    });
  } catch (error) {
    console.error("Clear cart error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while clearing cart.",
    });
  }
};
