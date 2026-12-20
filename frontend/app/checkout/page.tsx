
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface CartItem {
  product: {
    _id: string;
    name: string;
    price: number;
    images: string[];
  };
  quantity: number;
}

interface CartData {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
}

interface ShippingAddress {
  fullName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

const initialAddress: ShippingAddress = {
  fullName: "",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
};

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartData>({
    items: [],
    totalItems: 0,
    totalPrice: 0,
  });

  const [address, setAddress] = useState<ShippingAddress>(initialAddress);
  const [couponCode, setCouponCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchCart = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const response = await fetch(`${API_URL}/cart`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load cart.");
        }

        setCart(data.cart);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load cart."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCart();
  }, []);

  const handleAddressChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setAddress({
      ...address,
      [e.target.name]: e.target.value,
    });
  };

  const placeOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    setError("");
    setSuccess("");

    try {
      setPlacingOrder(true);

      const payload: {
        shippingAddress: ShippingAddress;
        couponCode?: string;
      } = {
        shippingAddress: address,
      };

      if (couponCode.trim()) {
        payload.couponCode = couponCode.trim();
      }

      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to place order.");
      }

      setSuccess(data.message || "Your order has been placed successfully!");

      setCart({
        items: [],
        totalItems: 0,
        totalPrice: 0,
      });

      setTimeout(() => {
        window.location.href = "/orders";
      }, 2000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Loading checkout...</p>
      </main>
    );
  }

  if (cart.items.length === 0 && !success) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-5 text-center">
        <p className="text-5xl">🛒</p>
        <h1 className="mt-4 text-2xl font-bold">Your cart is empty</h1>
        <a
          href="/"
          className="mt-6 rounded-full bg-violet-700 px-7 py-3 font-semibold text-white"
        >
          Continue Shopping
        </a>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-12 text-gray-900">
      <div className="mx-auto max-w-6xl">
        <a href="/cart" className="font-semibold text-violet-700">
          ← Back to Cart
        </a>

        <h1 className="mt-6 text-3xl font-extrabold">Checkout</h1>

        {error && (
          <div className="mt-6 rounded-xl bg-red-50 p-4 text-red-600">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-6 rounded-xl bg-green-50 p-4 text-green-700">
            {success}
            <p className="mt-1 text-sm">
              Redirecting to your orders...
            </p>
          </div>
        )}

        {!success && (
          <form
            onSubmit={placeOrder}
            className="mt-8 grid gap-8 lg:grid-cols-3"
          >
            <section className="rounded-2xl bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="text-xl font-bold">
                Shipping Information
              </h2>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">
                    Full Name
                  </label>
                  <input
                    name="fullName"
                    value={address.fullName}
                    onChange={handleAddressChange}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                    placeholder="Enter your full name"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">
                    Phone Number
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    value={address.phone}
                    onChange={handleAddressChange}
                    required
                    pattern="[0-9+\-\s()]{7,20}"
                    title="Enter a valid phone number"
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                    placeholder="Enter your phone number"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-2 block text-sm font-semibold">
                    Address
                  </label>
                  <textarea
                    name="addressLine"
                    value={address.addressLine}
                    onChange={handleAddressChange}
                    required
                    rows={3}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                    placeholder="House number, street, area"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    City
                  </label>
                  <input
                    name="city"
                    value={address.city}
                    onChange={handleAddressChange}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                    placeholder="City"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    State
                  </label>
                  <input
                    name="state"
                    value={address.state}
                    onChange={handleAddressChange}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                    placeholder="State"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    PIN Code
                  </label>
                  <input
                    name="postalCode"
                    value={address.postalCode}
                    onChange={handleAddressChange}
                    required
                    pattern="[0-9]{6}"
                    title="Enter a valid 6-digit PIN code"
                    maxLength={6}
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                    placeholder="6-digit PIN code"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Country
                  </label>
                  <input
                    name="country"
                    value={address.country}
                    onChange={handleAddressChange}
                    required
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-violet-600"
                  />
                </div>
              </div>

              <div className="mt-8 border-t pt-6">
                <h2 className="text-xl font-bold">Payment Method</h2>
                <div className="mt-4 rounded-xl border border-violet-300 bg-violet-50 p-4">
                  <p className="font-semibold">Cash on Delivery (COD)</p>
                  <p className="mt-1 text-sm text-gray-600">
                    Pay when your order is delivered.
                  </p>
                </div>
              </div>
            </section>

            <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Order Summary</h2>

              <div className="mt-5 space-y-4">
                {cart.items.map((item) => (
                  <div
                    key={item.product._id}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span className="text-gray-600">
                      {item.product.name} × {item.quantity}
                    </span>
                    <span className="font-semibold">
                      ₹{(
                        item.product.price * item.quantity
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-6 border-t pt-5">
                <label className="mb-2 block text-sm font-semibold">
                  Coupon Code (Optional)
                </label>
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  maxLength={30}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 uppercase outline-none focus:border-violet-600"
                  placeholder="Enter coupon code"
                />
                <p className="mt-2 text-xs text-gray-500">
                  Your coupon will be validated when you place the order.
                </p>
              </div>

              <div className="mt-6 flex justify-between border-t pt-5">
                <span className="font-semibold">Subtotal</span>
                <span className="text-xl font-extrabold">
                  ₹{cart.totalPrice.toLocaleString("en-IN")}
                </span>
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Any applicable discount will be calculated by the server.
              </p>

              <button
                type="submit"
                disabled={placingOrder || cart.items.length === 0}
                className="mt-6 w-full rounded-full bg-violet-700 py-3 font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {placingOrder ? "Placing Order..." : "Place Order"}
              </button>
            </aside>
          </form>
        )}
      </div>
    </main>
  );
}
