
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface OrderItem {
  product: string;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  _id: string;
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
  couponCode?: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  cancellationHistory: {
    reason: string;
    status: string;
    requestedAt: string;
  }[];
  createdAt: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState<string | null>(null);

  const fetchOrders = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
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

  const requestCancellation = async (orderId: string) => {
    const reason = window.prompt(
      "Please enter the reason for cancelling this order:"
    );

    if (!reason || !reason.trim()) {
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setCancellingOrder(orderId);

      const response = await fetch(
        `${API_URL}/orders/${orderId}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            reason: reason.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Cancellation request failed.");
      }

      alert(data.message || "Cancellation request submitted.");

      await fetchOrders();
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setCancellingOrder(null);
    }
  };

  const getStatusStyle = (status: string) => {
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

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-12 text-gray-900">
      <div className="mx-auto max-w-5xl">

        <a href="/" className="font-semibold text-violet-700">
          ← Continue Shopping
        </a>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">My Orders</h1>
            <p className="mt-2 text-gray-500">
              View and track your purchases.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            className="rounded-full border border-violet-700 px-5 py-2 font-semibold text-violet-700 hover:bg-violet-50"
          >
            Refresh Orders
          </button>
        </div>

        {loading && (
          <p className="mt-10 text-center text-gray-500">
            Loading your orders...
          </p>
        )}

        {error && (
          <div className="mt-8 rounded-xl bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {!loading && !error && orders.length === 0 && (
          <div className="mt-10 rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-5xl">📦</p>

            <h2 className="mt-4 text-xl font-bold">
              No orders yet
            </h2>

            <p className="mt-2 text-gray-500">
              Your purchases will appear here.
            </p>

            <a
              href="/"
              className="mt-6 inline-block rounded-full bg-violet-700 px-7 py-3 font-semibold text-white"
            >
              Start Shopping
            </a>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <div className="mt-8 space-y-6">
            {orders.map((order) => (
              <article
                key={order._id}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5">
                  <div>
                    <p className="text-sm text-gray-500">
                      Order ID
                    </p>

                    <p className="mt-1 break-all font-semibold">
                      {order._id}
                    </p>

                    <p className="mt-2 text-sm text-gray-500">
                      {new Date(order.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${getStatusStyle(
                      order.orderStatus
                    )}`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                <div className="mt-5">
                  <h2 className="font-bold">Products</h2>

                  <div className="mt-3 space-y-3">
                    {order.items.map((item, index) => (
                      <div
                        key={`${order._id}-${index}`}
                        className="flex flex-wrap justify-between gap-3 rounded-xl bg-gray-50 p-4"
                      >
                        <div>
                          <p className="font-semibold">
                            {item.name}
                          </p>

                          <p className="mt-1 text-sm text-gray-500">
                            Quantity: {item.quantity}
                          </p>
                        </div>

                        <p className="font-semibold">
                          ₹{(
                            item.price * item.quantity
                          ).toLocaleString("en-IN")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 grid gap-5 border-t pt-5 sm:grid-cols-2">
                  <div>
                    <h3 className="font-bold">
                      Delivery Address
                    </h3>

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

                  <div>
                    <h3 className="font-bold">
                      Payment Information
                    </h3>

                    <div className="mt-2 space-y-2 text-sm">
                      <p className="flex justify-between">
                        <span className="text-gray-500">Subtotal</span>
                        <span>
                          ₹{order.subtotal.toLocaleString("en-IN")}
                        </span>
                      </p>

                      <p className="flex justify-between">
                        <span className="text-gray-500">Discount</span>
                        <span>
                          -₹{order.discountAmount.toLocaleString("en-IN")}
                        </span>
                      </p>

                      <p className="flex justify-between border-t pt-3 font-bold">
                        <span>Total</span>
                        <span className="text-violet-700">
                          ₹{order.totalAmount.toLocaleString("en-IN")}
                        </span>
                      </p>

                      <p className="flex justify-between">
                        <span className="text-gray-500">Method</span>
                        <span>{order.paymentMethod}</span>
                      </p>

                      <p className="flex justify-between">
                        <span className="text-gray-500">Payment</span>
                        <span className="capitalize">
                          {order.paymentStatus.replace("_", " ")}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {order.couponCode && (
                  <p className="mt-4 text-sm text-green-700">
                    Coupon applied: {order.couponCode}
                  </p>
                )}

                {order.cancellationHistory?.map((request, index) => (
                  <div
                    key={index}
                    className="mt-4 rounded-xl bg-gray-50 p-4 text-sm"
                  >
                    <p className="font-semibold">
                      Cancellation request
                    </p>

                    <p className="mt-1 text-gray-600">
                      Reason: {request.reason}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 capitalize ${getStatusStyle(
                        request.status
                      )}`}
                    >
                      {request.status}
                    </span>
                  </div>
                ))}

                {["placed", "processing"].includes(order.orderStatus) &&
                  !order.cancellationHistory?.some(
                    (request) => request.status === "requested"
                  ) && (
                    <div className="mt-5 border-t pt-5">
                      <button
                        onClick={() => requestCancellation(order._id)}
                        disabled={cancellingOrder === order._id}
                        className="rounded-full border border-red-500 px-5 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {cancellingOrder === order._id
                          ? "Submitting..."
                          : "Request Cancellation"}
                      </button>
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
