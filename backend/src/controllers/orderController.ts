
import { Request, Response } from "express";
import mongoose from "mongoose";
import Cart from "../models/cart";
import Product from "../models/product";
import Order, { IOrderItem, IShippingAddress } from "../models/order";

// PLACE ORDER (Customer)
export const placeOrder = async (
  req: Request,
  res: Response
): Promise<void> => {
  const userId = req.user?.userId;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Please log in to place an order.",
    });
    return;
  }

  const address = req.body.shippingAddress;

  const requiredAddressFields = [
    "fullName",
    "phone",
    "addressLine",
    "city",
    "state",
    "postalCode",
    "country",
  ];

  if (
    !address ||
    typeof address !== "object" ||
    requiredAddressFields.some(
      (field) =>
        typeof address[field] !== "string" ||
        !address[field].trim()
    )
  ) {
    res.status(400).json({
      success: false,
      message: "Please provide a complete shipping address.",
    });
    return;
  }

  const shippingAddress: IShippingAddress = {
    fullName: address.fullName.trim(),
    phone: address.phone.trim(),
    addressLine: address.addressLine.trim(),
    city: address.city.trim(),
    state: address.state.trim(),
    postalCode: address.postalCode.trim(),
    country: address.country.trim(),
  };

  const session = await mongoose.startSession();

  try {
    let createdOrder: InstanceType<typeof Order> | null = null;

    // Start a MongoDB transaction
    await session.withTransaction(async () => {
      // Find the customer's cart
      const cart = await Cart.findOne({ user: userId }).session(session);

      if (!cart || cart.items.length === 0) {
        throw new Error("CART_EMPTY");
      }

      const orderItems: IOrderItem[] = [];
      let subtotal = 0;

      // Check stock and reduce inventory for every cart item
      for (const cartItem of cart.items) {
        const quantity = cartItem.quantity;
        const productId = cartItem.product;

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error("INVALID_CART_QUANTITY");
        }

        // Atomic stock check and reduction
        const product = await Product.findOneAndUpdate(
          {
            _id: productId,
            stock: { $gte: quantity },
          },
          {
            $inc: { stock: -quantity },
          },
          {
            new: true,
            session,
          }
        );

        if (!product) {
          const existingProduct = await Product.findById(productId)
            .session(session);

          if (!existingProduct) {
            throw new Error("PRODUCT_NOT_FOUND");
          }

          throw new Error("INSUFFICIENT_STOCK");
        }

        // Save purchase-time product details
        orderItems.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity,
        });

        subtotal += product.price * quantity;
      }

      subtotal = Number(subtotal.toFixed(2));

      // Create order using server-calculated prices
      const orders = await Order.create(
        [
          {
            user: userId,
            items: orderItems,
            shippingAddress,
            subtotal,
            discountAmount: 0,
            totalAmount: subtotal,
            paymentMethod: "COD",
            paymentStatus: "pending",
            orderStatus: "placed",
            cancellationHistory: [],
          },
        ],
        { session }
      );

      createdOrder = orders[0];

      // Clear the customer's cart only after order creation
      cart.items = [];
      await cart.save({ session });
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully!",
      order: createdOrder,
    });
  } catch (error) {
    console.error("Place order error:", error);

    const errorMessage =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    if (errorMessage === "CART_EMPTY") {
      res.status(400).json({
        success: false,
        message: "Your cart is empty.",
      });
      return;
    }

    if (errorMessage === "INSUFFICIENT_STOCK") {
      res.status(409).json({
        success: false,
        message: "Insufficient stock. Please update your cart.",
      });
      return;
    }

    if (errorMessage === "PRODUCT_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "A product in your cart no longer exists.",
      });
      return;
    }

    if (errorMessage === "INVALID_CART_QUANTITY") {
      res.status(400).json({
        success: false,
        message: "Your cart contains an invalid quantity.",
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Server error while placing order.",
    });
  } finally {
    await session.endSession();
  }
};

// GET CUSTOMER ORDER HISTORY
export const getMyOrders = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to view your orders.",
      });
      return;
    }

    const orders = await Order.find({ user: userId })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get customer orders error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching orders.",
    });
  }
};

// GET ONE CUSTOMER ORDER
export const getMyOrderById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to view this order.",
      });
      return;
    }

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    // Customers can only access their own orders
    const order = await Order.findOne({
      _id: id,
      user: userId,
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error("Get order details error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching order.",
    });
  }
};

// CUSTOMER REQUESTS ORDER CANCELLATION
export const requestOrderCancellation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    const { reason } = req.body;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Please log in to request cancellation.",
      });
      return;
    }

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    if (
      typeof reason !== "string" ||
      !reason.trim() ||
      reason.trim().length > 500
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide a cancellation reason (maximum 500 characters).",
      });
      return;
    }

    // Customer can only access their own order
    const order = await Order.findOne({
      _id: id,
      user: userId,
    });

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    // Only placed or processing orders can be cancelled
    if (!["placed", "processing"].includes(order.orderStatus)) {
      res.status(400).json({
        success: false,
        message: "This order is no longer eligible for cancellation.",
      });
      return;
    }

    // Prevent duplicate pending requests
    const pendingRequest = order.cancellationHistory.some(
      (request) => request.status === "requested"
    );

    if (pendingRequest) {
      res.status(409).json({
        success: false,
        message: "A cancellation request is already pending.",
      });
      return;
    }

    order.cancellationHistory.push({
      reason: reason.trim(),
      requestedBy: new mongoose.Types.ObjectId(userId),
      requestedAt: new Date(),
      status: "requested",
    });

    await order.save();

    res.status(200).json({
      success: true,
      message: "Cancellation request submitted successfully!",
      order,
    });
  } catch (error) {
    console.error("Cancellation request error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while requesting cancellation.",
    });
  }
};

// ADMIN: VIEW PENDING CANCELLATION REQUESTS
export const getPendingCancellationRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const orders = await Order.find({
      "cancellationHistory.status": "requested",
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("Get cancellation requests error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching cancellation requests.",
    });
  }
};


// ADMIN: APPROVE OR REJECT CANCELLATION REQUEST
export const reviewCancellationRequest = async (
  req: Request,
  res: Response
): Promise<void> => {
  const adminId = req.user?.userId;
  const { id } = req.params;
  const { action, adminNote } = req.body;

  if (!adminId) {
    res.status(401).json({
      success: false,
      message: "Admin authentication required.",
    });
    return;
  }

  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({
      success: false,
      message: "Invalid order ID.",
    });
    return;
  }

  if (!["approve", "reject"].includes(action)) {
    res.status(400).json({
      success: false,
      message: "Action must be approve or reject.",
    });
    return;
  }

  if (
    adminNote !== undefined &&
    (typeof adminNote !== "string" || adminNote.length > 500)
  ) {
    res.status(400).json({
      success: false,
      message: "Admin note must be text with a maximum of 500 characters.",
    });
    return;
  }

  const session = await mongoose.startSession();

  try {
    let reviewedOrder: InstanceType<typeof Order> | null = null;

    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      // Find an outstanding cancellation request
      const requestIndex = order.cancellationHistory.findIndex(
        (request) => request.status === "requested"
      );

      if (requestIndex === -1) {
        throw new Error("NO_PENDING_REQUEST");
      }

      const cancellationRequest =
        order.cancellationHistory[requestIndex];

      if (action === "approve") {
        // Only placed or processing orders can be cancelled
        if (!["placed", "processing"].includes(order.orderStatus)) {
          throw new Error("ORDER_NOT_CANCELLABLE");
        }

        // Restore stock for every purchased product
        for (const item of order.items) {
          const stockResult = await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          );

          if (stockResult.matchedCount === 0) {
            throw new Error("PRODUCT_NOT_FOUND");
          }
        }

        order.orderStatus = "cancelled";

        // A previously paid order requires refund processing
        if (order.paymentStatus === "paid") {
          order.paymentStatus = "refund_pending";
        }

        cancellationRequest.status = "approved";
      } else {
        // Rejection does not change stock or order status
        cancellationRequest.status = "rejected";
      }

      cancellationRequest.reviewedBy =
        new mongoose.Types.ObjectId(adminId);

      cancellationRequest.reviewedAt = new Date();

      if (adminNote?.trim()) {
        cancellationRequest.adminNote = adminNote.trim();
      }

      await order.save({ session });

      reviewedOrder = order;
    });

    res.status(200).json({
      success: true,
      message:
        action === "approve"
          ? "Cancellation approved and stock restored successfully!"
          : "Cancellation request rejected successfully.",
      order: reviewedOrder,
    });
  } catch (error) {
    console.error("Review cancellation error:", error);

    const errorMessage =
      error instanceof Error ? error.message : "UNKNOWN_ERROR";

    const errors: Record<string, { status: number; message: string }> = {
      ORDER_NOT_FOUND: {
        status: 404,
        message: "Order not found.",
      },
      NO_PENDING_REQUEST: {
        status: 409,
        message: "No pending cancellation request exists.",
      },
      ORDER_NOT_CANCELLABLE: {
        status: 400,
        message: "This order is no longer eligible for cancellation.",
      },
      PRODUCT_NOT_FOUND: {
        status: 409,
        message: "A product from this order no longer exists. Stock restoration could not be completed.",
      },
    };

    const knownError = errors[errorMessage];

    res.status(knownError?.status ?? 500).json({
      success: false,
      message:
        knownError?.message ??
        "Server error while reviewing cancellation request.",
    });
  } finally {
    await session.endSession();
  }
};
