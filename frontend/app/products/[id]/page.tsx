
"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";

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

interface Review {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user?: {
    name?: string;
  };
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

function ProductDetailsContent() {
  const params = useParams();
    const productId = String(params.id);

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchProductAndReviews = async () => {
    try {
      setLoading(true);

      const [productResponse, reviewResponse] = await Promise.all([
        fetch(`${API_URL}/products/${productId}`),
        fetch(`${API_URL}/reviews/${productId}`),
      ]);

      const productData = await productResponse.json();
      const reviewData = await reviewResponse.json();

      if (!productResponse.ok || !productData.success) {
        throw new Error(productData.message || "Product not found.");
      }

      setProduct(productData.product);
      setReviews(reviewData.success ? reviewData.reviews : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load product."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProductAndReviews();
  }, [productId]);

  const handleSubmitReview = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    try {
      setSubmitting(true);
      setMessage("");

      const response = await fetch(`${API_URL}/reviews/${productId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rating, comment }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to submit review.");
      }

      setMessage("Your review was submitted successfully!");
      setComment("");
      setRating(5);

      await fetchProductAndReviews();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <main className="p-10 text-center">Loading product...</main>;
  }

  if (error || !product) {
    return (
      <main className="p-10 text-center text-red-600">
        {error || "Product not found."}
        <p className="mt-4">
          <a href="/" className="text-violet-700 underline">Back to shop</a>
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-6xl">
        <a href="/" className="font-semibold text-violet-700">
          ← Back to Shop
        </a>

        <section className="mt-6 grid gap-10 rounded-3xl bg-white p-6 shadow-sm md:grid-cols-2 md:p-10">
          <div className="flex min-h-72 items-center justify-center rounded-2xl bg-violet-50">
            {product.images?.length ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-80 w-full rounded-2xl object-contain"
              />
            ) : (
              <span className="text-8xl">🛍️</span>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="font-bold uppercase tracking-wider text-violet-700">
              {product.category}
            </p>

            <h1 className="mt-3 text-3xl font-extrabold md:text-4xl">
              {product.name}
            </h1>

            <p className="mt-4 text-amber-500">
              ★ {Number(product.averageRating || 0).toFixed(1)} / 5
              <span className="ml-2 text-gray-500">
                ({product.numReviews} reviews)
              </span>
            </p>

            <p className="mt-5 text-3xl font-extrabold">
              ₹{product.price.toLocaleString("en-IN")}
            </p>

            <p className="mt-5 leading-7 text-gray-600">
              {product.description}
            </p>

            <p className={`mt-5 font-semibold ${
              product.stock > 0 ? "text-green-600" : "text-red-600"
            }`}>
              {product.stock > 0
                ? `${product.stock} items available`
                : "Out of stock"}
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-extrabold">Customer Reviews</h2>

          {reviews.length === 0 ? (
            <p className="mt-5 rounded-xl bg-white p-6 text-gray-500">
              No reviews yet. Be the first to review this product after delivery.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {reviews.map((review) => (
                <article
                  key={review._id}
                  className="rounded-2xl bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap justify-between gap-2">
                    <p className="font-bold">
                      {review.user?.name || "Customer"}
                    </p>
                    <p className="text-sm text-gray-500">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <p className="mt-2 text-amber-500">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </p>

                  <p className="mt-3 leading-7 text-gray-600">
                    {review.comment}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="mt-12 rounded-2xl bg-white p-6 shadow-sm md:p-8">
          <h2 className="text-2xl font-extrabold">Write a Review</h2>

          <p className="mt-2 text-sm text-gray-500">
            Only customers with a delivered order can submit a review.
          </p>

          {message && (
            <p className="mt-4 rounded-lg bg-violet-50 p-3 text-violet-800">
              {message}
            </p>
          )}

          <form onSubmit={handleSubmitReview} className="mt-6 space-y-5">
            <div>
              <label className="mb-2 block font-semibold">
                Your Rating
              </label>

              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="rounded-lg border border-gray-300 px-4 py-3"
              >
                <option value={5}>★★★★★ - Excellent</option>
                <option value={4}>★★★★ - Very Good</option>
                <option value={3}>★★★ - Good</option>
                <option value={2}>★★ - Fair</option>
                <option value={1}>★ - Poor</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block font-semibold">
                Your Comment
              </label>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
                minLength={3}
                maxLength={1000}
                rows={5}
                placeholder="Share your experience with this product..."
                className="w-full rounded-xl border border-gray-300 p-4 outline-none focus:border-violet-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-violet-700 px-8 py-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Review"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
export default function ProductDetailsPage() {
  return (
    <Suspense fallback={<p className="p-6">Loading product details...</p>}>
      <ProductDetailsContent />
    </Suspense>
  );
}