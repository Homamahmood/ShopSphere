
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

interface Customer {
  name: string;
  email: string;
}

interface CancellationRequest {
  reason: string;
  status: string;
  requestedAt: string;
  adminNote?: string;
}

interface Order {
  _id: string;
  user: Customer | string;
  items: OrderItem[];
  shippingAddress: {
    fullName: string;
    phone: string;
    addressLine: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  cancellationHistory: CancellationRequest[];
  createdAt: string;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const getHeaders = () => {
    const token = localStorage.getItem("token");

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");

      if (!token) {
        window.location.href = "/login";
        return;
      }

      const user = JSON.parse(localStorage.getItem("user") || "{}");

      if (user.role !== "admin") {
        window.location.href = "/";
        return;
      }

      const response = await fetch(`${API_URL}/orders/admin`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(data.orders || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (orderId: string, orderStatus: string) => {
    try {
      setUpdatingId(orderId);

      const response = await fetch(
        `${API_URL}/orders/admin/${orderId}/status`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ orderStatus }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update order.");
      }

      alert(data.message);
      await fetchOrders();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUpdatingId(null);
    }
  };

  const reviewCancellation = async (
    orderId: string,
    action: "approve" | "reject"
  ) => {
    const adminNote = window.prompt(
      `Enter an optional note for this ${action === "approve" ? "approval" : "rejection"}:`
    );

    if (adminNote === null) {
      return;
    }

    try {
      setReviewingId(orderId);

      const response = await fetch(
        `${API_URL}/orders/admin/cancellations/${orderId}/review`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ action, adminNote }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to review request.");
      }

      alert(data.message);
      await fetchOrders();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setReviewingId(null);
    }
  };

  const formatMoney = (amount: number) =>
    `₹${(amount || 0).toLocaleString("en-IN")}`;

  const statusStyle = (status: string) => {
    switch (status) {
      case "delivered":
      case "approved":
        return "bg-green-100 text-green-700";
      case "cancelled":
      case "rejected":
        return "bg-red-100 text-red-700";
      case "shipped":
        return "bg-blue-100 text-blue-700";
      case "processing":
      case "requested":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        Loading customer orders...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-6xl">
        <a href="/admin" className="font-semibold text-purple-700">
          ← Back to Dashboard
        </a>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">Order Management</h1>
            <p className="mt-2 text-gray-500">
              Manage customer orders and cancellation requests.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            className="rounded-full border border-purple-700 px-5 py-2 font-semibold text-purple-700"
          >
            Refresh Orders
          </button>
        </div>

        {error && (
          <div className="mt-8 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {!error && orders.length === 0 && (
          <div className="mt-8 rounded-2xl bg-white p-10 text-center">
            No customer orders found.
          </div>
        )}

        <div className="mt-8 space-y-6">
          {orders.map((order) => {
            const customer =
              typeof order.user === "object" ? order.user : null;

            const pendingCancellation =
              order.cancellationHistory?.find(
                (request) => request.status === "requested"
              );

            return (
              <article
                key={order._id}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap justify-between gap-4 border-b pb-5">
                  <div>
                    <p className="text-sm text-gray-500">Order ID</p>
                    <p className="mt-1 break-all font-semibold">
                      {order._id}
                    </p>
                    <p className="mt-2 text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <span
                    className={`h-fit rounded-full px-4 py-2 text-sm font-semibold capitalize ${statusStyle(order.orderStatus)}`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <h2 className="font-bold">Customer Details</h2>
                    <p className="mt-2 text-sm text-gray-600">
                      {customer?.name || "Customer"}
                      <br />
                      {customer?.email || ""}
                    </p>
                  </div>

                  <div>
                    <h2 className="font-bold">Delivery Address</h2>
                    <p className="mt-2 text-sm leading-6 text-gray-600">
                      {order.shippingAddress.fullName}
                      <br />
                      {order.shippingAddress.phone}
                      <br />
                      {order.shippingAddress.addressLine}
                      <br />
                      {order.shippingAddress.city},{" "}
                      {order.shippingAddress.state}
                      <br />
                      {order.shippingAddress.postalCode},{" "}
                      {order.shippingAddress.country}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t pt-5">
                  <h2 className="font-bold">Ordered Products</h2>

                  <div className="mt-3 space-y-3">
                    {order.items.map((item, index) => (
                      <div
                        key={index}
                        className="flex justify-between gap-3 rounded-xl bg-gray-50 p-4"
                      >
                        <div>
                          <p className="font-semibold">{item.name}</p>
                          <p className="text-sm text-gray-500">
                            Quantity: {item.quantity}
                          </p>
                        </div>

                        <p className="font-semibold">
                          {formatMoney(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap justify-between gap-4 border-t pt-5">
                  <div className="space-y-1 text-sm">
                    <p>Subtotal: {formatMoney(order.subtotal)}</p>
                    <p>Discount: {formatMoney(order.discountAmount)}</p>
                    <p>
                      Payment: {order.paymentMethod} / {order.paymentStatus}
                    </p>
                  </div>

                  <div className="text-xl font-extrabold text-purple-700">
                    Total: {formatMoney(order.totalAmount)}
                  </div>
                </div>

                {pendingCancellation && (
                  <div className="mt-5 rounded-xl border border-yellow-300 bg-yellow-50 p-5">
                    <h3 className="font-bold text-yellow-900">
                      Pending Cancellation Request
                    </h3>

                    <p className="mt-2 text-sm text-gray-700">
                      Reason: {pendingCancellation.reason}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Requested:{" "}
                      {new Date(
                        pendingCancellation.requestedAt
                      ).toLocaleString("en-IN")}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        onClick={() =>
                          reviewCancellation(order._id, "approve")
                        }
                        disabled={reviewingId === order._id}
                        className="rounded-full bg-green-600 px-5 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        Approve Cancellation
                      </button>

                      <button
                        onClick={() =>
                          reviewCancellation(order._id, "reject")
                        }
                        disabled={reviewingId === order._id}
                        className="rounded-full bg-red-600 px-5 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        Reject Cancellation
                      </button>
                    </div>
                  </div>
                )}

                {!pendingCancellation &&
                  ["placed", "processing", "shipped"].includes(
                    order.orderStatus
                  ) && (
                    <div className="mt-5 border-t pt-5">
                      <label className="mb-2 block text-sm font-semibold">
                        Update Order Status
                      </label>

                      <div className="flex flex-wrap gap-3">
                        <select
                          id={`status-${order._id}`}
                          defaultValue=""
                          className="rounded-lg border px-4 py-2"
                        >
                          <option value="" disabled>
                            Select next status
                          </option>
                          {order.orderStatus === "placed" && (
                            <option value="processing">Processing</option>
                          )}
                          {order.orderStatus === "processing" && (
                            <option value="shipped">Shipped</option>
                          )}
                          {order.orderStatus === "shipped" && (
                            <option value="delivered">Delivered</option>
                          )}
                        </select>

                        <button
                          disabled={updatingId === order._id}
                          onClick={() => {
                            const select = document.getElementById(
                              `status-${order._id}`
                            ) as HTMLSelectElement;

                            if (!select.value) {
                              alert("Please select a status first.");
                              return;
                            }

                            updateStatus(order._id, select.value);
                          }}
                          className="rounded-full bg-purple-700 px-5 py-2 font-semibold text-white disabled:opacity-50"
                        >
                          {updatingId === order._id
                            ? "Updating..."
                            : "Update Status"}
                        </button>
                      </div>
                    </div>
                  )}
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
