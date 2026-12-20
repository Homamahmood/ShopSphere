
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  stock: number;
  averageRating?: number;
  numReviews?: number;
}

interface WishlistData {
  products: Product[];
}

export default function WishlistPage() {
  const [wishlist, setWishlist] = useState<WishlistData>({
    products: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);

  const getToken = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return null;
    }

    return token;
  };

  const fetchWishlist = async () => {
    const token = getToken();
    if (!token) return;

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/wishlist`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load wishlist.");
      }

      setWishlist(data.wishlist);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  const removeProduct = async (productId: string) => {
    const token = getToken();
    if (!token) return;

    try {
      setBusyProduct(productId);

      const response = await fetch(`${API_URL}/wishlist/${productId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to remove product.");
      }

      setWishlist(data.wishlist);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Remove failed.");
    } finally {
      setBusyProduct(null);
    }
  };

  const clearWishlist = async () => {
    const token = getToken();
    if (!token) return;

    if (!window.confirm("Are you sure you want to clear your wishlist?")) {
      return;
    }

    try {
      setClearing(true);

      const response = await fetch(`${API_URL}/wishlist/clear`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to clear wishlist.");
      }

      setWishlist(data.wishlist);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Clear failed.");
    } finally {
      setClearing(false);
    }
  };

  const addToCart = async (productId: string) => {
    const token = getToken();
    if (!token) return;

    try {
      setBusyProduct(productId);

      const response = await fetch(`${API_URL}/cart`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId,
          quantity: 1,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add product to cart.");
      }

      alert("Product added to cart successfully!");
    } catch (err) {
      alert(err instanceof Error ? err.message : "Add to cart failed.");
    } finally {
      setBusyProduct(null);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-12 text-gray-900">
      <div className="mx-auto max-w-6xl">
        <a href="/" className="font-semibold text-violet-700">
          ← Continue Shopping
        </a>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">My Wishlist</h1>
            <p className="mt-2 text-gray-500">
              Your favourite products, all in one place.
            </p>
          </div>

          {!loading && wishlist.products.length > 0 && (
            <button
              onClick={clearWishlist}
              disabled={clearing}
              className="rounded-full border border-red-200 px-5 py-2 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {clearing ? "Clearing..." : "Clear Wishlist"}
            </button>
          )}
        </div>

        {loading && (
          <p className="mt-8 text-gray-500">Loading your wishlist...</p>
        )}

        {error && (
          <div className="mt-8 rounded-xl bg-red-50 p-4 text-red-600">
            {error}
            <button
              onClick={fetchWishlist}
              className="ml-3 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && wishlist.products.length === 0 && (
          <div className="mt-8 rounded-2xl bg-white p-12 text-center shadow-sm">
            <p className="text-6xl">♡</p>
            <h2 className="mt-4 text-xl font-bold">
              Your wishlist is empty
            </h2>
            <p className="mt-2 text-gray-500">
              Save products you love and find them here later.
            </p>
            <a
              href="/"
              className="mt-6 inline-block rounded-full bg-violet-700 px-7 py-3 font-semibold text-white hover:bg-violet-800"
            >
              Explore Products
            </a>
          </div>
        )}

        {!loading && !error && wishlist.products.length > 0 && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {wishlist.products.map((product) => (
              <article
                key={product._id}
                className="overflow-hidden rounded-2xl bg-white shadow-sm"
              >
                <div className="flex h-56 items-center justify-center bg-violet-50">
                  {product.images?.length ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-6xl">🛍️</span>
                  )}
                </div>

                <div className="p-5">
                  <h2 className="text-lg font-bold">{product.name}</h2>

                  <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                    {product.description}
                  </p>

                  {product.averageRating !== undefined && (
                    <p className="mt-2 text-sm text-amber-600">
                      ★ {product.averageRating.toFixed(1)} (
                      {product.numReviews || 0} reviews)
                    </p>
                  )}

                  <p className="mt-3 text-xl font-extrabold text-violet-700">
                    ₹{product.price.toLocaleString("en-IN")}
                  </p>

                  <p className={`mt-1 text-sm ${
                    product.stock > 0 ? "text-green-600" : "text-red-600"
                  }`}>
                    {product.stock > 0
                      ? `${product.stock} in stock`
                      : "Out of stock"}
                  </p>

                  <button
                    onClick={() => addToCart(product._id)}
                    disabled={busyProduct === product._id || product.stock <= 0}
                    className="mt-4 w-full rounded-full bg-violet-700 py-3 font-semibold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {busyProduct === product._id
                      ? "Please wait..."
                      : "Add to Cart"}
                  </button>

                  <button
                    onClick={() => removeProduct(product._id)}
                    disabled={busyProduct === product._id}
                    className="mt-3 w-full rounded-full border border-red-200 py-2 font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Remove from Wishlist
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
