
import { Request, Response } from "express";
import mongoose from "mongoose";

import Cart from "../models/cart";
import Product from "../models/product";
import Order, {
  IOrderItem,
  IShippingAddress,
} from "../models/order";
import Coupon from "../models/coupon";

// ======================================================
// 1. PLACE ORDER WITH COUPON AND INVENTORY VALIDATION
// ======================================================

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
  const rawCouponCode = req.body.couponCode;

  // Validate shipping address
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

  // Validate optional coupon code
  if (
    rawCouponCode !== undefined &&
    (
      typeof rawCouponCode !== "string" ||
      !rawCouponCode.trim() ||
      !/^[a-zA-Z0-9_-]{3,30}$/.test(rawCouponCode.trim())
    )
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid coupon code format.",
    });
    return;
  }

  const couponCode =
    typeof rawCouponCode === "string"
      ? rawCouponCode.trim().toUpperCase()
      : undefined;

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

    // All checkout operations happen in one transaction
    await session.withTransaction(async () => {

      // STEP 1: Find customer cart
      const cart = await Cart.findOne({
        user: userId,
      }).session(session);

      if (!cart || cart.items.length === 0) {
        throw new Error("CART_EMPTY");
      }

      const orderItems: IOrderItem[] = [];
      let subtotal = 0;

      // STEP 2: Validate stock and reduce inventory
      for (const cartItem of cart.items) {
        const quantity = cartItem.quantity;
        const productId = cartItem.product;

        if (!Number.isInteger(quantity) || quantity < 1) {
          throw new Error("INVALID_CART_QUANTITY");
        }

        // Atomic stock validation and reduction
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
          const existingProduct = await Product.findById(
            productId
          ).session(session);

          if (!existingProduct) {
            throw new Error("PRODUCT_NOT_FOUND");
          }

          throw new Error("INSUFFICIENT_STOCK");
        }

        // Save product details at purchase time
        orderItems.push({
          product: product._id,
          name: product.name,
          price: product.price,
          quantity,
        });

        subtotal += product.price * quantity;
      }

      subtotal = Math.round(
        (subtotal + Number.EPSILON) * 100
      ) / 100;

      // STEP 3: Validate coupon
      let discountAmount = 0;
      let appliedCouponCode: string | undefined;

      if (couponCode) {
        const coupon = await Coupon.findOne({
          code: couponCode,
        }).session(session);

        if (!coupon) {
          throw new Error("COUPON_NOT_FOUND");
        }

        if (!coupon.isActive) {
          throw new Error("COUPON_INACTIVE");
        }

        if (coupon.expiryDate <= new Date()) {
          throw new Error("COUPON_EXPIRED");
        }

        if (coupon.usedCount >= coupon.usageLimit) {
          throw new Error("COUPON_LIMIT_REACHED");
        }

        if (subtotal < coupon.minOrderAmount) {
          throw new Error("COUPON_MINIMUM_NOT_MET");
        }

        // STEP 4: Calculate discount
        if (coupon.discountType === "percentage") {
          discountAmount =
            (subtotal * coupon.discountValue) / 100;

          if (coupon.maxDiscountAmount !== undefined) {
            discountAmount = Math.min(
              discountAmount,
              coupon.maxDiscountAmount
            );
          }
        } else {
          discountAmount = coupon.discountValue;
        }

        // Discount cannot exceed subtotal
        discountAmount = Math.min(
          subtotal,
          Math.round(
            (discountAmount + Number.EPSILON) * 100
          ) / 100
        );

        // STEP 5: Atomically increase coupon usage
        const usageResult = await Coupon.updateOne(
          {
            _id: coupon._id,
            isActive: true,
            expiryDate: { $gt: new Date() },
            $expr: {
              $lt: ["$usedCount", "$usageLimit"],
            },
          },
          {
            $inc: { usedCount: 1 },
          },
          { session }
        );

        if (usageResult.modifiedCount !== 1) {
          throw new Error("COUPON_UNAVAILABLE");
        }

        appliedCouponCode = coupon.code;
      }

      // STEP 6: Calculate final amount
      const totalAmount = Number(
        (subtotal - discountAmount).toFixed(2)
      );

      // STEP 7: Create order
      const orders = await Order.create(
        [
          {
            user: userId,
            items: orderItems,
            shippingAddress,
            subtotal,
            discountAmount,
            totalAmount,
            couponCode: appliedCouponCode,
            paymentMethod: "COD",
            paymentStatus: "pending",
            orderStatus: "placed",
            cancellationHistory: [],
          },
        ],
        { session }
      );

      createdOrder = orders[0];

      // STEP 8: Clear cart after successful checkout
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

    const errors: Record<
      string,
      { status: number; message: string }
    > = {
      CART_EMPTY: {
        status: 400,
        message: "Your cart is empty.",
      },
      INVALID_CART_QUANTITY: {
        status: 400,
        message: "Your cart contains an invalid quantity.",
      },
      PRODUCT_NOT_FOUND: {
        status: 404,
        message: "A product in your cart no longer exists.",
      },
      INSUFFICIENT_STOCK: {
        status: 409,
        message: "Insufficient stock. Please update your cart.",
      },
      COUPON_NOT_FOUND: {
        status: 404,
        message: "Coupon code does not exist.",
      },
      COUPON_INACTIVE: {
        status: 400,
        message: "This coupon is deactivated.",
      },
      COUPON_EXPIRED: {
        status: 400,
        message: "This coupon has expired.",
      },
      COUPON_LIMIT_REACHED: {
        status: 400,
        message: "This coupon has reached its usage limit.",
      },
      COUPON_MINIMUM_NOT_MET: {
        status: 400,
        message: "Your order does not meet the minimum amount for this coupon.",
      },
      COUPON_UNAVAILABLE: {
        status: 409,
        message: "This coupon is no longer available.",
      },
    };

    const knownError = errors[errorMessage];

    res.status(knownError?.status ?? 500).json({
      success: false,
      message:
        knownError?.message ??
        "Server error while placing order.",
    });

  } finally {
    await session.endSession();
  }
};


// ======================================================
// 2. GET CUSTOMER ORDER HISTORY
// ======================================================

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

    const orders = await Order.find({
      user: userId,
    }).sort({ createdAt: -1 });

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


// ======================================================
// 3. GET ONE CUSTOMER ORDER
// ======================================================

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

    // Customers can only view their own orders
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


// ======================================================
// 4. CUSTOMER REQUESTS ORDER CANCELLATION
// ======================================================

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


// ======================================================
// 5. ADMIN: GET PENDING CANCELLATION REQUESTS
// ======================================================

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


// ======================================================
// 6. ADMIN: APPROVE OR REJECT CANCELLATION
// ======================================================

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
    (
      typeof adminNote !== "string" ||
      adminNote.length > 500
    )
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

      // Find a pending cancellation request
      const requestIndex = order.cancellationHistory.findIndex(
        (request) => request.status === "requested"
      );

      if (requestIndex === -1) {
        throw new Error("NO_PENDING_REQUEST");
      }

      const cancellationRequest =
        order.cancellationHistory[requestIndex];

      if (action === "approve") {

        if (!["placed", "processing"].includes(order.orderStatus)) {
          throw new Error("ORDER_NOT_CANCELLABLE");
        }

        // Restore purchased stock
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

        // Mark refund as pending for previously paid orders
        if (order.paymentStatus === "paid") {
          order.paymentStatus = "refund_pending";
        }

        // Release coupon usage after approved cancellation
        if (order.couponCode) {
          await Coupon.updateOne(
            {
              code: order.couponCode,
              usedCount: { $gt: 0 },
            },
            {
              $inc: { usedCount: -1 },
            },
            { session }
          );
        }

        cancellationRequest.status = "approved";

      } else {
        // Rejection does not restore stock or change order status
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

    const errors: Record<
      string,
      { status: number; message: string }
    > = {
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


// ======================================================
// 7. ADMIN: GET ALL ORDERS
// ======================================================

export const getAllOrders = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });

  } catch (error) {
    console.error("Get all orders error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching orders.",
    });
  }
};


// ======================================================
// 8. ADMIN: UPDATE ORDER STATUS
// ======================================================

export const updateOrderStatus = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
      return;
    }

    const allowedStatuses = [
      "processing",
      "shipped",
      "delivered",
    ];

    
if (
  typeof orderStatus !== "string" ||
  (
    orderStatus !== "processing" &&
    orderStatus !== "shipped" &&
    orderStatus !== "delivered"
  )
) {
  res.status(400).json({
    success: false,
    message: "Status must be processing, shipped or delivered.",
  });
  return;
}


    const order = await Order.findById(id);

    if (!order) {
      res.status(404).json({
        success: false,
        message: "Order not found.",
      });
      return;
    }

    if (order.orderStatus === "cancelled") {
      res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be updated.",
      });
      return;
    }

    // Enforce valid order status progression
    const allowedTransitions: Record<string, string[]> = {
      placed: ["processing"],
      processing: ["shipped"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: [],
    };

    if (
      !allowedTransitions[order.orderStatus].includes(orderStatus)
    ) {
      res.status(400).json({
        success: false,
        message: `Cannot change order status from ${order.orderStatus} to ${orderStatus}.`,
      });
      return;
    }

    order.orderStatus = orderStatus;

    await order.save();

    res.status(200).json({
      success: true,
      message: "Order status updated successfully!",
      order,
    });

  } catch (error) {
    console.error("Update order status error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while updating order status.",
    });
  }
};
