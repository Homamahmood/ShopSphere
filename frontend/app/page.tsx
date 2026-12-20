
"use client";

import { useEffect, useMemo, useState } from "react";

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  images: string[];
  averageRating: number;
  numReviews: number;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const categories = ["All", "Electronics", "Fashion", "Home"];

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("default");
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 8;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [addingProduct, setAddingProduct] = useState<string | null>(null);
  const [addingWishlist, setAddingWishlist] = useState<string | null>(null);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/products`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load products.");
        }

        setProducts(data.products);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading products."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Load existing cart count
  useEffect(() => {
    const fetchCartCount = async () => {
      const token = localStorage.getItem("token");

      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/cart`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (response.ok && data.success) {
          setCartCount(data.cart.totalItems);
        }
      } catch (error) {
        console.error("Unable to load cart count:", error);
      }
    };

    fetchCartCount();
  }, []);

  // Add product to cart
  const handleAddToCart = async (productId: string) => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setAddingProduct(productId);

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

      setCartCount(data.cart.totalItems);
      alert("Product added to cart!");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setAddingProduct(null);
    }
  };

  // Add product to wishlist
  const handleAddToWishlist = async (productId: string) => {
    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setAddingWishlist(productId);

      const response = await fetch(`${API_URL}/wishlist`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ productId }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to add to wishlist.");
      }

      alert("Product added to wishlist!");
    } catch (err) {
      alert(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setAddingWishlist(null);
    }
  };

  // Search, category filtering and sorting
  const filteredProducts = useMemo(() => {
    const result = products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });

    if (sortOrder === "low-high") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortOrder === "high-low") {
      result.sort((a, b) => b.price - a.price);
    }

    return result;
  }, [products, category, search, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(
    filteredProducts.length / productsPerPage
  );

  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * productsPerPage,
    currentPage * productsPerPage
  );

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="bg-violet-700 px-4 py-2 text-center text-sm text-white">
        🎉 Special offers are here! Free shipping on orders above ₹999.
      </div>

      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4">
          <a
            href="/"
            className="text-2xl font-extrabold tracking-tight text-violet-700"
          >
            Shop<span className="text-gray-900">Sphere.</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <a href="/" className="hover:text-violet-700">Home</a>
            <a href="#products" className="hover:text-violet-700">Shop</a>
            <a href="#categories" className="hover:text-violet-700">Categories</a>
            <a href="#about" className="hover:text-violet-700">About</a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="/login"
              className="hidden text-sm font-semibold hover:text-violet-700 sm:block"
            >
              Login
            </a>

            <a
              href="/register"
              className="hidden rounded-full bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 sm:block"
            >
              Sign Up
            </a>

            <a
              href="/wishlist"
              className="rounded-full bg-pink-50 px-4 py-2.5 text-sm font-semibold text-pink-700 hover:bg-pink-100"
            >
              ♡ Wishlist
            </a>

            <a
              href="/cart"
              className="rounded-full bg-gray-100 px-4 py-2.5 text-sm font-semibold hover:bg-violet-100"
            >
              🛒 Cart ({cartCount})
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero section */}
        <section className="mx-auto max-w-7xl px-5 py-12 md:py-20">
          <div className="grid items-center gap-10 overflow-hidden rounded-3xl bg-violet-50 p-8 md:grid-cols-2 md:p-16">
            <div>
              <span className="inline-block rounded-full bg-violet-100 px-4 py-2 text-sm font-semibold text-violet-700">
                ✨ Your everyday shopping destination
              </span>

              <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
                Discover Your
                <span className="block text-violet-700">Perfect Style.</span>
              </h1>

              <p className="mt-5 max-w-lg leading-7 text-gray-600">
                Explore amazing products, discover exciting deals and enjoy
                a smarter shopping experience with ShopSphere.
              </p>

              <a
                href="#products"
                className="mt-8 inline-block rounded-full bg-violet-700 px-8 py-4 font-semibold text-white shadow-lg shadow-violet-200 transition hover:-translate-y-1 hover:bg-violet-800"
              >
                Explore Products →
              </a>

              <div className="mt-10 flex gap-8">
                <div>
                  <p className="text-2xl font-extrabold">{products.length}</p>
                  <p className="text-sm text-gray-500">Products</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold">24/7</p>
                  <p className="text-sm text-gray-500">Shopping</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold">4.9★</p>
                  <p className="text-sm text-gray-500">Experience</p>
                </div>
              </div>
            </div>

            <div className="flex min-h-64 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-200 to-fuchsia-100 p-8">
              <div className="text-center">
                <div className="text-9xl">🛍️</div>
                <p className="mt-4 text-xl font-bold text-violet-900">
                  Shop More. Live Better.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="mx-auto max-w-7xl px-5 py-10">
          <div className="mb-7">
            <p className="text-sm font-bold uppercase tracking-widest text-violet-700">
              Browse collections
            </p>
            <h2 className="mt-2 text-3xl font-extrabold">
              Shop by Category
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { name: "Electronics", emoji: "🎧", color: "bg-blue-50" },
              { name: "Fashion", emoji: "👕", color: "bg-pink-50" },
              { name: "Home", emoji: "🏡", color: "bg-amber-50" },
              { name: "All", emoji: "🛍️", color: "bg-violet-50" },
            ].map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setCategory(item.name);
                  setCurrentPage(1);
                  document.getElementById("products")?.scrollIntoView({
                    behavior: "smooth",
                  });
                }}
                className={`${item.color} rounded-2xl p-6 text-center transition hover:-translate-y-1 hover:shadow-md`}
              >
                <div className="text-5xl">{item.emoji}</div>
                <p className="mt-3 font-bold">
                  {item.name === "All" ? "All Products" : item.name}
                </p>
              </button>
            ))}
          </div>
        </section>

        {/* Products */}
        <section id="products" className="mx-auto max-w-7xl px-5 py-16">
          <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-violet-700">
                Handpicked for you
              </p>
              <h2 className="mt-2 text-3xl font-extrabold">
                Featured Products
              </h2>
              <p className="mt-2 text-gray-500">
                Find something you will love.
              </p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search products..."
              className="w-full rounded-full border border-gray-200 px-5 py-3 outline-none transition focus:border-violet-600 md:max-w-xs"
            />

            <select
              value={sortOrder}
              onChange={(e) => {
                setSortOrder(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-full border border-gray-200 px-5 py-3 outline-none focus:border-violet-600 md:max-w-xs"
            >
              <option value="default">Default sorting</option>
              <option value="low-high">Price: Low to High</option>
              <option value="high-low">Price: High to Low</option>
            </select>
          </div>

          <div className="mb-8 flex flex-wrap gap-3">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => {
                  setCategory(item);
                  setCurrentPage(1);
                }}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                  category === item
                    ? "bg-violet-700 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-violet-100"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {loading && (
            <p className="py-12 text-center text-gray-500">
              Loading products...
            </p>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 p-5 text-center text-red-600">
              {error}
            </p>
          )}

          {!loading && !error && (
            <>
              <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
                {paginatedProducts.map((product) => (
                  <article
                    key={product._id}
                    className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="flex h-40 items-center justify-center bg-violet-50 text-7xl md:h-52">
                      {product.images?.length ? (
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        "🛍️"
                      )}
                    </div>

                    <div className="p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">
                        {product.category}
                      </p>

                      <h3 className="mt-2 font-bold">{product.name}</h3>
                      <a
  href={`/products/${product._id}`}
  className="mt-2 inline-block text-sm font-semibold text-violet-700 hover:underline"
>
  View Details & Reviews →
</a>
                      <p className="mt-2 text-sm text-amber-500">
                        ★ {product.averageRating} / 5 ({product.numReviews} reviews)
                      </p>

                      <p className="mt-3 text-lg font-extrabold">
                        ₹{product.price.toLocaleString("en-IN")}
                      </p>

                      <p
                        className={`mt-1 text-xs font-semibold ${
                          product.stock > 0
                            ? "text-green-600"
                            : "text-red-600"
                        }`}
                      >
                        {product.stock > 0
                          ? `${product.stock} available`
                          : "Out of stock"}
                      </p>

                      <button
                        disabled={
                          product.stock <= 0 ||
                          addingProduct === product._id
                        }
                        onClick={() => handleAddToCart(product._id)}
                        className="mt-4 w-full rounded-full bg-violet-700 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-gray-400"
                      >
                        {addingProduct === product._id
                          ? "Adding..."
                          : "+ Add to Cart"}
                      </button>

                      <button
                        onClick={() => handleAddToWishlist(product._id)}
                        disabled={addingWishlist === product._id}
                        className="mt-2 w-full rounded-full border border-pink-200 py-2.5 text-sm font-semibold text-pink-700 transition hover:bg-pink-50 disabled:opacity-50"
                      >
                        {addingWishlist === product._id
                          ? "Saving..."
                          : "♡ Add to Wishlist"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <p className="py-12 text-center text-gray-500">
                  No products found. Try another search.
                </p>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-4">
                  <button
                    onClick={() =>
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                    }
                    disabled={currentPage === 1}
                    className="rounded-full bg-gray-100 px-5 py-2 font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <span className="text-sm font-semibold text-gray-600">
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    onClick={() =>
                      setCurrentPage((prev) =>
                        Math.min(prev + 1, totalPages)
                      )
                    }
                    disabled={currentPage === totalPages}
                    className="rounded-full bg-violet-700 px-5 py-2 font-semibold text-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Benefits */}
        <section className="border-y border-gray-100 bg-gray-50">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 text-center sm:grid-cols-3">
            <div>
              <div className="text-3xl">🚚</div>
              <h3 className="mt-3 font-bold">Fast Delivery</h3>
              <p className="mt-2 text-sm text-gray-500">
                Convenient delivery to your doorstep.
              </p>
            </div>

            <div>
              <div className="text-3xl">🔒</div>
              <h3 className="mt-3 font-bold">Secure Shopping</h3>
              <p className="mt-2 text-sm text-gray-500">
                A safer and smoother shopping experience.
              </p>
            </div>

            <div>
              <div className="text-3xl">💬</div>
              <h3 className="mt-3 font-bold">Customer Support</h3>
              <p className="mt-2 text-sm text-gray-500">
                We are here to help with your orders.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="about" className="bg-gray-950 px-5 py-12 text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 md:flex-row">
          <div>
            <h2 className="text-2xl font-extrabold text-violet-400">
              ShopSphere.
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-6 text-gray-400">
              Your one-stop destination for quality products and a better
              online shopping experience.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick Links</h3>
            <div className="mt-3 flex flex-col gap-2 text-sm text-gray-400">
              <a href="/" className="hover:text-white">Home</a>
              <a href="#products" className="hover:text-white">Products</a>
              <a href="#categories" className="hover:text-white">Categories</a>
              <a href="/wishlist" className="hover:text-white">Wishlist</a>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-gray-800 pt-6 text-center text-sm text-gray-500">
          © 2026 ShopSphere. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
