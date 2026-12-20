
import { Request, Response } from "express";
import User from "../models/user";
import Order from "../models/order";

export const getCustomers = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const search = String(req.query.search || "").trim();

    const filter: Record<string, unknown> = {
      role: "customer",
    };

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;

    const [customers, totalCustomers] = await Promise.all([
      User.find(filter)
        .select("name email role createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter),
    ]);

    const customerIds = customers.map((customer) => customer._id);

    const orderCounts = await Order.aggregate([
      {
        $match: {
          user: { $in: customerIds },
        },
      },
      {
        $group: {
          _id: "$user",
          totalOrders: { $sum: 1 },
        },
      },
    ]);

    const orderCountMap = new Map(
      orderCounts.map((item) => [String(item._id), item.totalOrders])
    );

    const formattedCustomers = customers.map((customer) => ({
      ...customer,
      totalOrders: orderCountMap.get(String(customer._id)) || 0,
    }));

    res.status(200).json({
      success: true,
      customers: formattedCustomers,
      totalCustomers,
      totalPages: Math.ceil(totalCustomers / limit),
      currentPage: page,
      limit,
    });
  } catch (error) {
    console.error("Get customers error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch customers.",
    });
  }
};
