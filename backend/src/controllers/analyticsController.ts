
import { Request, Response } from "express";

import Order from "../models/order";
import Product from "../models/product";
import User from "../models/user";

// ============================================
// DATE FILTER HELPER
// ============================================

const getDateFilter = (
  req: Request
): { filter: Record<string, any>; error?: string } => {
  const from = req.query.from;
  const to = req.query.to;

  const filter: Record<string, any> = {};
  const createdAt: Record<string, Date> = {};

  // Validate date query parameters
  if (
    (from !== undefined && typeof from !== "string") ||
    (to !== undefined && typeof to !== "string")
  ) {
    return {
      filter,
      error: "Dates must be provided in YYYY-MM-DD format.",
    };
  }

  const parseDate = (value: string): Date | null => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return null;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      return null;
    }

    return date;
  };

  if (typeof from === "string") {
    const fromDate = parseDate(from);

    if (!fromDate) {
      return {
        filter,
        error: "Invalid start date. Use YYYY-MM-DD.",
      };
    }

    createdAt.$gte = fromDate;
  }

  if (typeof to === "string") {
    const toDate = parseDate(to);

    if (!toDate) {
      return {
        filter,
        error: "Invalid end date. Use YYYY-MM-DD.",
      };
    }

    // Include the entire end date
    const nextDay = new Date(toDate);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    createdAt.$lt = nextDay;
  }

  if (
    typeof from === "string" &&
    typeof to === "string" &&
    from > to
  ) {
    return {
      filter,
      error: "Start date cannot be later than end date.",
    };
  }

  if (Object.keys(createdAt).length > 0) {
    filter.createdAt = createdAt;
  }

  return { filter };
};


// ============================================
// 1. ADMIN: ANALYTICS OVERVIEW
// ============================================

export const getAnalyticsOverview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { filter, error } = getDateFilter(req);

    if (error) {
      res.status(400).json({
        success: false,
        message: error,
      });
      return;
    }

    const [
      orderSummary,
      orderStatusSummary,
      totalProducts,
      totalCustomers,
      lowStockProducts,
    ] = await Promise.all([
      // Calculate overall order and revenue figures
      Order.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,

            totalOrders: { $sum: 1 },

            cancelledOrders: {
              $sum: {
                $cond: [
                  { $eq: ["$orderStatus", "cancelled"] },
                  1,
                  0,
                ],
              },
            },

            totalOrderValue: {
              $sum: {
                $cond: [
                  { $ne: ["$orderStatus", "cancelled"] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            deliveredSalesValue: {
              $sum: {
                $cond: [
                  { $eq: ["$orderStatus", "delivered"] },
                  "$totalAmount",
                  0,
                ],
              },
            },

            paidRevenue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$paymentStatus", "paid"] },
                      { $ne: ["$orderStatus", "cancelled"] },
                    ],
                  },
                  "$totalAmount",
                  0,
                ],
              },
            },
          },
        },
      ]),

      // Count orders according to their status
      Order.aggregate([
        { $match: filter },
        {
          $group: {
            _id: "$orderStatus",
            count: { $sum: 1 },
          },
        },
      ]),

      Product.countDocuments(),

      User.countDocuments({
        role: "customer",
      }),

      Product.countDocuments({
        stock: { $lte: 5 },
      }),
    ]);

    const summary = orderSummary[0] || {
      totalOrders: 0,
      cancelledOrders: 0,
      totalOrderValue: 0,
      deliveredSalesValue: 0,
      paidRevenue: 0,
    };

    const nonCancelledOrders =
      summary.totalOrders - summary.cancelledOrders;

    const averageOrderValue =
      nonCancelledOrders > 0
        ? Number(
            (summary.totalOrderValue / nonCancelledOrders).toFixed(2)
          )
        : 0;

    const ordersByStatus: Record<string, number> = {
      placed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };

    orderStatusSummary.forEach((item) => {
      ordersByStatus[item._id] = item.count;
    });

    res.status(200).json({
      success: true,
      message: "Analytics overview retrieved successfully.",

      overview: {
        totalProducts,
        totalCustomers,
        totalOrders: summary.totalOrders,
        cancelledOrders: summary.cancelledOrders,
        activeOrders: nonCancelledOrders,
        totalOrderValue: summary.totalOrderValue,
        deliveredSalesValue: summary.deliveredSalesValue,
        paidRevenue: summary.paidRevenue,
        averageOrderValue,
        lowStockProducts,
      },

      ordersByStatus,
    });
  } catch (error) {
    console.error("Analytics overview error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while retrieving analytics.",
    });
  }
};


// ============================================
// 2. ADMIN: DATE-WISE SALES REPORT
// ============================================

export const getSalesReport = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { filter, error } = getDateFilter(req);

    if (error) {
      res.status(400).json({
        success: false,
        message: error,
      });
      return;
    }

    const sales = await Order.aggregate([
      { $match: filter },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },

          totalOrders: { $sum: 1 },

          cancelledOrders: {
            $sum: {
              $cond: [
                { $eq: ["$orderStatus", "cancelled"] },
                1,
                0,
              ],
            },
          },

          salesValue: {
            $sum: {
              $cond: [
                { $ne: ["$orderStatus", "cancelled"] },
                "$totalAmount",
                0,
              ],
            },
          },

          deliveredSalesValue: {
            $sum: {
              $cond: [
                { $eq: ["$orderStatus", "delivered"] },
                "$totalAmount",
                0,
              ],
            },
          },

          paidRevenue: {
            $sum: {
              $cond: [
                { $eq: ["$paymentStatus", "paid"] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.status(200).json({
      success: true,
      message: "Date-wise sales report retrieved successfully.",
      count: sales.length,
      sales,
    });
  } catch (error) {
    console.error("Sales report error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while generating sales report.",
    });
  }
};


// ============================================
// 3. ADMIN: BEST-SELLING PRODUCTS
// ============================================

export const getBestSellingProducts = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { filter, error } = getDateFilter(req);

    if (error) {
      res.status(400).json({
        success: false,
        message: error,
      });
      return;
    }

    const rawLimit = req.query.limit;
    let limit = 10;

    if (rawLimit !== undefined) {
      if (
        typeof rawLimit !== "string" ||
        !/^\d+$/.test(rawLimit)
      ) {
        res.status(400).json({
          success: false,
          message: "Limit must be a positive whole number.",
        });
        return;
      }

      limit = Number(rawLimit);

      if (limit < 1 || limit > 50) {
        res.status(400).json({
          success: false,
          message: "Limit must be between 1 and 50.",
        });
        return;
      }
    }

    const bestSellingProducts = await Order.aggregate([
      {
        $match: {
          ...filter,
          orderStatus: { $ne: "cancelled" },
        },
      },

      { $unwind: "$items" },

      {
        $group: {
          _id: "$items.product",

          productName: {
            $first: "$items.name",
          },

          unitsSold: {
            $sum: "$items.quantity",
          },

          salesValue: {
            $sum: {
              $multiply: [
                "$items.price",
                "$items.quantity",
              ],
            },
          },
        },
      },

      { $sort: { unitsSold: -1 } },
      { $limit: limit },
    ]);

    res.status(200).json({
      success: true,
      message: "Best-selling products retrieved successfully.",
      count: bestSellingProducts.length,
      products: bestSellingProducts,
    });
  } catch (error) {
    console.error("Best-selling products error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while retrieving best-selling products.",
    });
  }
};


// ============================================
// 4. ADMIN: ORDER STATISTICS
// ============================================

export const getOrderStatistics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { filter, error } = getDateFilter(req);

    if (error) {
      res.status(400).json({
        success: false,
        message: error,
      });
      return;
    }

    const statistics = await Order.aggregate([
      { $match: filter },

      {
        $group: {
          _id: "$orderStatus",

          count: {
            $sum: 1,
          },

          totalOrderValue: {
            $sum: "$totalAmount",
          },
        },
      },

      { $sort: { _id: 1 } },
    ]);

    const summary = {
      placed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      total: 0,
    };

    statistics.forEach((item) => {
      if (item._id in summary && item._id !== "total") {
        summary[item._id as keyof typeof summary] = item.count;
      }

      summary.total += item.count;
    });

    res.status(200).json({
      success: true,
      message: "Order statistics retrieved successfully.",
      statistics,
      summary,
    });
  } catch (error) {
    console.error("Order statistics error:", error);

    res.status(500).json({
      success: false,
      message: "Server error while retrieving order statistics.",
    });
  }
};
