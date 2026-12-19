
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface CartItem {
  product: {
    _id: string;
    name: string;
    description: string;
    price: number;
    images: string[];
    stock: number;
  };
  quantity: number;
}

interface CartData {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
}

export default function CartPage() {
  const [cart, setCart] = useState<CartData>({
    items: [],
    totalItems: 0,
    totalPrice: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingProduct, setUpdatingProduct] = useState<string | null>(null);
  const [removingProduct, setRemovingProduct] = useState<string | null>(null);

  const fetchCart = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setLoading(true);
      setError("");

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
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const updateQuantity = async (productId: string, quantity: number) => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setUpdatingProduct(productId);

      const response = await fetch(`${API_URL}/cart/${productId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update quantity.");
      }

      setCart(data.cart);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setUpdatingProduct(null);
    }
  };

  const removeItem = async (productId: string) => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setRemovingProduct(productId);

      const response = await fetch(`${API_URL}/cart/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to remove product.");
      }

      setCart(data.cart);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Remove failed.");
    } finally {
      setRemovingProduct(null);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-12 text-gray-900">
      <div className="mx-auto max-w-5xl">
        <a href="/" className="font-semibold text-violet-700">
          ← Continue Shopping
        </a>

        <h1 className="mt-6 text-3xl font-extrabold">Shopping Cart</h1>

        {loading && (
          <p className="mt-8 text-gray-500">Loading your cart...</p>
        )}

        {error && (
          <p className="mt-8 rounded-xl bg-red-50 p-4 text-red-600">
            {error}
          </p>
        )}

        {!loading && !error && cart.items.length === 0 && (
          <div className="mt-8 rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-5xl">🛒</p>
            <h2 className="mt-4 text-xl font-bold">Your cart is empty</h2>

            <a
              href="/"
              className="mt-6 inline-block rounded-full bg-violet-700 px-7 py-3 font-semibold text-white"
            >
              Start Shopping
            </a>
          </div>
        )}

        {!loading && !error && cart.items.length > 0 && (
          <div className="mt-8 grid gap-8 md:grid-cols-3">
            <section className="space-y-4 md:col-span-2">
              {cart.items.map((item) => (
                <article
                  key={item.product._id}
                  className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm sm:flex-row"
                >
                  <div className="flex h-28 w-full items-center justify-center rounded-xl bg-violet-50 text-5xl sm:w-28">
                    {item.product.images?.length ? (
                      <img
                        src={item.product.images[0]}
                        alt={item.product.name}
                        className="h-full w-full rounded-xl object-cover"
                      />
                    ) : (
                      "🛍️"
                    )}
                  </div>

                  <div className="flex-1">
                    <h2 className="font-bold">{item.product.name}</h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {item.product.description}
                    </p>

                    <p className="mt-2 font-extrabold text-violet-700">
                      ₹{item.product.price.toLocaleString("en-IN")}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        disabled={
                          updatingProduct === item.product._id ||
                          item.quantity <= 1
                        }
                        onClick={() =>
                          updateQuantity(item.product._id, item.quantity - 1)
                        }
                        className="rounded-lg bg-gray-100 px-3 py-1 disabled:opacity-40"
                      >
                        −
                      </button>

                      <span className="font-semibold">{item.quantity}</span>

                      <button
                        disabled={
                          updatingProduct === item.product._id ||
                          item.quantity >= item.product.stock
                        }
                        onClick={() =>
                          updateQuantity(item.product._id, item.quantity + 1)
                        }
                        className="rounded-lg bg-gray-100 px-3 py-1 disabled:opacity-40"
                      >
                        +
                      </button>

                      <button
                        disabled={removingProduct === item.product._id}
                        onClick={() => removeItem(item.product._id)}
                        className="ml-auto text-sm font-semibold text-red-600 disabled:opacity-40"
                      >
                        {removingProduct === item.product._id
                          ? "Removing..."
                          : "Remove"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </section>

            <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Order Summary</h2>

              <div className="mt-5 flex justify-between text-sm">
                <span>Total Items</span>
                <span>{cart.totalItems}</span>
              </div>

              <div className="mt-4 flex justify-between border-t pt-4">
                <span className="font-semibold">Subtotal</span>

                <span className="text-xl font-extrabold">
                  ₹{cart.totalPrice.toLocaleString("en-IN")}
                </span>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                Shipping and applicable discounts are calculated at checkout.
              </p>

              <button
                disabled
                className="mt-6 w-full rounded-full bg-violet-700 py-3 font-semibold text-white opacity-60"
              >
                Checkout (Coming Next)
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
