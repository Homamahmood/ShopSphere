 
"use client";

import { useMemo, useState } from "react";

const products = [
  { id: 1, name: "Wireless Headphones", category: "Electronics", price: 2499, oldPrice: 3499, emoji: "🎧", color: "bg-violet-100", rating: 4.8 },
  { id: 2, name: "Smart Watch Pro", category: "Electronics", price: 3999, oldPrice: 4999, emoji: "⌚", color: "bg-blue-100", rating: 4.7 },
  { id: 3, name: "Premium Sneakers", category: "Fashion", price: 1999, oldPrice: 2999, emoji: "👟", color: "bg-orange-100", rating: 4.6 },
  { id: 4, name: "Classic Backpack", category: "Fashion", price: 1299, oldPrice: 1799, emoji: "🎒", color: "bg-green-100", rating: 4.5 },
  { id: 5, name: "Modern Table Lamp", category: "Home", price: 899, oldPrice: 1299, emoji: "💡", color: "bg-yellow-100", rating: 4.4 },
  { id: 6, name: "Travel Coffee Mug", category: "Home", price: 599, oldPrice: 899, emoji: "☕", color: "bg-pink-100", rating: 4.7 },
  { id: 7, name: "Digital Camera", category: "Electronics", price: 8999, oldPrice: 10999, emoji: "📷", color: "bg-cyan-100", rating: 4.9 },
  { id: 8, name: "Stylish Sunglasses", category: "Fashion", price: 799, oldPrice: 1199, emoji: "🕶️", color: "bg-rose-100", rating: 4.5 },
];

const categories = ["All", "Electronics", "Fashion", "Home"];

export default function Home() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState<number[]>([]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [category, search]);

  return (
    <div className="min-h-screen bg-white text-gray-900">
      {/* Announcement */}
      <div className="bg-violet-700 px-4 py-2 text-center text-sm text-white">
        🎉 Special offers are here! Free shipping on orders above ₹999.
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-4">
          <a href="#" className="text-2xl font-extrabold tracking-tight text-violet-700">
            Shop<span className="text-gray-900">Sphere.</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <a href="#" className="hover:text-violet-700">Home</a>
            <a href="#products" className="hover:text-violet-700">Shop</a>
            <a href="#categories" className="hover:text-violet-700">Categories</a>
            <a href="#about" className="hover:text-violet-700">About</a>
          </nav>

          <div className="flex items-center gap-3">
            <a href="/login" className="hidden text-sm font-semibold hover:text-violet-700 sm:block">
              Login
            </a>
            <a href="/register" className="hidden rounded-full bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 sm:block">
              Sign Up
            </a>
            <button
              onClick={() => alert(`You have ${cart.length} item(s) in your cart.`)}
              className="relative rounded-full bg-gray-100 px-4 py-2.5 text-sm font-semibold hover:bg-violet-100"
            >
              🛒 Cart
              {cart.length > 0 && (
                <span className="ml-1 rounded-full bg-violet-700 px-2 py-0.5 text-xs text-white">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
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
                  <p className="text-2xl font-extrabold">500+</p>
                  <p className="text-sm text-gray-500">Products</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold">10k+</p>
                  <p className="text-sm text-gray-500">Happy customers</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold">4.9★</p>
                  <p className="text-sm text-gray-500">Customer rating</p>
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
            <h2 className="mt-2 text-3xl font-extrabold">Shop by Category</h2>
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
                  document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                }}
                className={`${item.color} rounded-2xl p-6 text-center transition hover:-translate-y-1 hover:shadow-md`}
              >
                <div className="text-5xl">{item.emoji}</div>
                <p className="mt-3 font-bold">{item.name === "All" ? "All Products" : item.name}</p>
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
              <h2 className="mt-2 text-3xl font-extrabold">Featured Products</h2>
              <p className="mt-2 text-gray-500">Find something you'll love.</p>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full rounded-full border border-gray-200 px-5 py-3 outline-none transition focus:border-violet-600 md:max-w-xs"
            />
          </div>

          <div className="mb-8 flex flex-wrap gap-3">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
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

          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className={`${product.color} flex h-40 items-center justify-center text-7xl transition group-hover:scale-105 md:h-52`}>
                  {product.emoji}
                </div>

                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">
                    {product.category}
                  </p>
                  <h3 className="mt-2 font-bold">{product.name}</h3>
                  <p className="mt-2 text-sm text-amber-500">
                    ★ {product.rating} / 5
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-lg font-extrabold">
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-sm text-gray-400 line-through">
                      ₹{product.oldPrice.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <button
                    onClick={() => setCart((previous) => [...previous, product.id])}
                    className="mt-4 w-full rounded-full bg-violet-700 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-800"
                  >
                    + Add to Cart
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
        </section>

        {/* Benefits */}
        <section className="border-y border-gray-100 bg-gray-50">
          <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 text-center sm:grid-cols-3">
            <div>
              <div className="text-3xl">🚚</div>
              <h3 className="mt-3 font-bold">Fast Delivery</h3>
              <p className="mt-2 text-sm text-gray-500">Convenient delivery to your doorstep.</p>
            </div>
            <div>
              <div className="text-3xl">🔒</div>
              <h3 className="mt-3 font-bold">Secure Shopping</h3>
              <p className="mt-2 text-sm text-gray-500">A safer and smoother shopping experience.</p>
            </div>
            <div>
              <div className="text-3xl">💬</div>
              <h3 className="mt-3 font-bold">Customer Support</h3>
              <p className="mt-2 text-sm text-gray-500">We're here to help with your orders.</p>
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
              <a href="#" className="hover:text-white">Home</a>
              <a href="#products" className="hover:text-white">Products</a>
              <a href="#categories" className="hover:text-white">Categories</a>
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
