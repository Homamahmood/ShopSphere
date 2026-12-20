
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  images?: string[];
}

const emptyForm = {
  name: "",
  description: "",
  price: "",
  category: "",
  stock: "",
  images: "",
};

export default function AdminProductsPage() {
  const router = useRouter();

  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);

  const getToken = () => localStorage.getItem("token");

  const loadProducts = async () => {
    try {
      const response = await fetch(`${API_URL}/products`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load products.");
      }

      setProducts(data.products || []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load products."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = localStorage.getItem("user");
    const token = localStorage.getItem("token");

    if (!token || !user) {
      router.replace("/login");
      return;
    }

    try {
      const parsedUser = JSON.parse(user);

      if (parsedUser.role !== "admin") {
        router.replace("/");
        return;
      }

      loadProducts();
    } catch {
      router.replace("/login");
    }
  }, [router]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setSelectedImage(null);
  };

  // Upload image to backend
  const uploadImage = async (token: string): Promise<string | null> => {
    if (!selectedImage) return null;

    const imageData = new FormData();
    imageData.append("image", selectedImage);

    const response = await fetch(`${API_URL}/uploads/product-image`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: imageData,
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Image upload failed.");
    }

    return data.imageUrl;
  };

  // CREATE OR UPDATE PRODUCT
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      category: form.category.trim(),
      stock: Number(form.stock),
      images: form.images
        .split(",")
        .map((url) => url.trim())
        .filter(Boolean),
    };

    if (
      !payload.name ||
      !payload.description ||
      !payload.category ||
      !Number.isFinite(payload.price) ||
      payload.price <= 0 ||
      !Number.isInteger(payload.stock) ||
      payload.stock < 0
    ) {
      setMessage("Please enter valid product details.");
      return;
    }

    if (selectedImage && selectedImage.size > 5 * 1024 * 1024) {
      setMessage("Image size must not exceed 5 MB.");
      return;
    }

    setSaving(true);

    try {
      // Upload selected image first
      const uploadedImageUrl = await uploadImage(token);

      // Combine existing URLs and uploaded image
      const finalPayload = {
        ...payload,
        images: [
          ...payload.images,
          ...(uploadedImageUrl ? [uploadedImageUrl] : []),
        ],
      };

      const url = editingId
        ? `${API_URL}/products/${editingId}`
        : `${API_URL}/products`;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(finalPayload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save product.");
      }

      setMessage(
        editingId
          ? "Product updated successfully!"
          : "Product added successfully!"
      );

      resetForm();
      await loadProducts();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  // EDIT PRODUCT
  const handleEdit = (product: Product) => {
    setEditingId(product._id);

    setForm({
      name: product.name,
      description: product.description,
      price: String(product.price),
      category: product.category,
      stock: String(product.stock),
      images: product.images?.join(", ") || "",
    });

    setSelectedImage(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // DELETE PRODUCT
  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to delete product.");
      }

      setMessage("Product deleted successfully!");
      await loadProducts();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to delete product."
      );
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-6xl">

        {/* HEADER */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Product Management
            </h1>
            <p className="mt-2 text-gray-600">
              Add, update and manage your store products.
            </p>
          </div>

          <button
            onClick={() => router.push("/admin")}
            className="rounded-lg bg-gray-800 px-5 py-3 text-white hover:bg-gray-700"
          >
            Back to Dashboard
          </button>
        </div>

        {message && (
          <div className="mb-5 rounded-lg bg-blue-100 p-4 text-blue-800">
            {message}
          </div>
        )}

        {/* PRODUCT FORM */}
        <section className="mb-10 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            {editingId ? "Edit Product" : "Add New Product"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">

            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Product Name
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                className="w-full rounded-lg border p-3"
                placeholder="Enter product name"
              />
            </div>

            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                required
                rows={3}
                className="w-full rounded-lg border p-3"
                placeholder="Enter product description"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Price (₹)
                </label>
                <input
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Category
                </label>
                <input
                  name="category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="Electronics"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Stock Quantity
                </label>
                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>
            </div>

            {/* EXISTING IMAGE URL OPTION */}
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Image URLs (comma-separated, optional)
              </label>
              <input
                name="images"
                value={form.images}
                onChange={handleChange}
                className="w-full rounded-lg border p-3"
                placeholder="https://example.com/image.jpg"
              />
            </div>

            {/* IMAGE FILE UPLOAD */}
            <div>
              <label className="mb-1 block font-medium text-gray-700">
                Upload Product Image (JPG, PNG or WEBP)
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  setSelectedImage(e.target.files?.[0] || null)
                }
                className="w-full rounded-lg border p-3"
              />

              {selectedImage && (
                <p className="mt-2 text-sm text-green-600">
                  Selected: {selectedImage.name}
                </p>
              )}

              <p className="mt-1 text-sm text-gray-500">
                Maximum image size: 5 MB.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-purple-700 px-6 py-3 font-semibold text-white hover:bg-purple-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Product"
                    : "Add Product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg bg-gray-200 px-6 py-3 text-gray-800"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        {/* PRODUCT LIST */}
        <section className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            All Products ({products.length})
          </h2>

          {loading ? (
            <p className="text-gray-600">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="text-gray-600">No products found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product._id} className="border-b">
                      <td className="p-3 font-medium text-gray-900">
                        {product.name}
                      </td>

                      <td className="p-3 text-gray-700">
                        {product.category}
                      </td>

                      <td className="p-3 text-gray-700">
                        ₹{product.price}
                      </td>

                      <td className="p-3 text-gray-700">
                        <span
                          className={
                            product.stock <= 5
                              ? "font-semibold text-red-600"
                              : "text-gray-700"
                          }
                        >
                          {product.stock}
                        </span>
                      </td>

                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(product._id)}
                            className="rounded bg-red-600 px-3 py-2 text-white hover:bg-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
