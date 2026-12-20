
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

interface Coupon {
  _id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  isActive: boolean;
}

const emptyForm = {
  code: "",
  discountType: "percentage" as "percentage" | "fixed",
  discountValue: "",
  expiryDate: "",
  usageLimit: "",
  minOrderAmount: "0",
  maxDiscountAmount: "",
};

export default function AdminCouponsPage() {
  const router = useRouter();

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const getToken = () => localStorage.getItem("token");

  const loadCoupons = async () => {
    try {
      const response = await fetch(`${API_URL}/coupons`, {
        headers: {
          Authorization: `Bearer ${getToken()}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load coupons.");
      }

      setCoupons(data.coupons || []);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to load coupons."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");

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

      loadCoupons();
    } catch {
      router.replace("/login");
    }
  }, [router]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    const payload: {
      code: string;
      discountType: "percentage" | "fixed";
      discountValue: number;
      expiryDate: string;
      usageLimit: number;
      minOrderAmount: number;
      maxDiscountAmount?: number;
    } = {
      code: form.code.trim().toUpperCase(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      expiryDate: new Date(form.expiryDate).toISOString(),
      usageLimit: Number(form.usageLimit),
      minOrderAmount: Number(form.minOrderAmount),
    };

    if (form.maxDiscountAmount.trim()) {
      if (form.discountType !== "percentage") {
        setMessage("Maximum discount is only available for percentage coupons.");
        return;
      }

      payload.maxDiscountAmount = Number(form.maxDiscountAmount);
    }

    if (
      !/^[A-Z0-9_-]{3,30}$/.test(payload.code) ||
      !Number.isFinite(payload.discountValue) ||
      payload.discountValue <= 0 ||
      (payload.discountType === "percentage" &&
        payload.discountValue > 100) ||
      !Number.isInteger(payload.usageLimit) ||
      payload.usageLimit < 1 ||
      !Number.isFinite(payload.minOrderAmount) ||
      payload.minOrderAmount < 0 ||
      (payload.maxDiscountAmount !== undefined &&
        (!Number.isFinite(payload.maxDiscountAmount) ||
          payload.maxDiscountAmount <= 0)) ||
      !form.expiryDate ||
      new Date(form.expiryDate) <= new Date()
    ) {
      setMessage("Please enter valid coupon details and a future expiry date.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(
        editingId
          ? `${API_URL}/coupons/${editingId}`
          : `${API_URL}/coupons`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to save coupon.");
      }

      setMessage(
        editingId
          ? "Coupon updated successfully!"
          : "Coupon created successfully!"
      );

      resetForm();
      setLoading(true);
      await loadCoupons();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (coupon: Coupon) => {
    setEditingId(coupon._id);

    setForm({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      expiryDate: new Date(coupon.expiryDate).toISOString().slice(0, 10),
      usageLimit: String(coupon.usageLimit),
      minOrderAmount: String(coupon.minOrderAmount),
      maxDiscountAmount: coupon.maxDiscountAmount
        ? String(coupon.maxDiscountAmount)
        : "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeactivate = async (id: string) => {
    if (!window.confirm("Are you sure you want to deactivate this coupon?")) {
      return;
    }

    const token = getToken();

    if (!token) {
      router.replace("/login");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/coupons/${id}/deactivate`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to deactivate coupon.");
      }

      setMessage("Coupon deactivated successfully!");
      setLoading(true);
      await loadCoupons();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to deactivate coupon."
      );
    }
  };

  const formatMoney = (amount: number) =>
    `₹${(amount || 0).toLocaleString("en-IN")}`;

  return (
    <main className="min-h-screen bg-gray-100 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Coupon Management
            </h1>
            <p className="mt-2 text-gray-600">
              Create, update and manage discount coupons.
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

        <section className="mb-10 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            {editingId ? "Edit Coupon" : "Create New Coupon"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Coupon Code
                </label>
                <input
                  name="code"
                  value={form.code}
                  onChange={handleChange}
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9_-]{3,30}"
                  className="w-full rounded-lg border p-3 uppercase"
                  placeholder="WELCOME10"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Discount Type
                </label>
                <select
                  name="discountType"
                  value={form.discountType}
                  onChange={handleChange}
                  className="w-full rounded-lg border p-3"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (₹)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Discount Value
                </label>
                <input
                  name="discountValue"
                  type="number"
                  min="0.01"
                  max={form.discountType === "percentage" ? 100 : undefined}
                  step="0.01"
                  value={form.discountValue}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="10"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Expiry Date
                </label>
                <input
                  name="expiryDate"
                  type="date"
                  min={undefined}
                  value={form.expiryDate}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Usage Limit
                </label>
                <input
                  name="usageLimit"
                  type="number"
                  min="1"
                  step="1"
                  value={form.usageLimit}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border p-3"
                  placeholder="100"
                />
              </div>

              <div>
                <label className="mb-1 block font-medium text-gray-700">
                  Minimum Order Amount (₹)
                </label>
                <input
                  name="minOrderAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.minOrderAmount}
                  onChange={handleChange}
                  className="w-full rounded-lg border p-3"
                />
              </div>

              {form.discountType === "percentage" && (
                <div>
                  <label className="mb-1 block font-medium text-gray-700">
                    Maximum Discount (₹, optional)
                  </label>
                  <input
                    name="maxDiscountAmount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.maxDiscountAmount}
                    onChange={handleChange}
                    className="w-full rounded-lg border p-3"
                    placeholder="500"
                  />
                </div>
              )}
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
                    ? "Update Coupon"
                    : "Create Coupon"}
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

        <section className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            All Coupons ({coupons.length})
          </h2>

          {loading ? (
            <p className="text-gray-600">Loading coupons...</p>
          ) : coupons.length === 0 ? (
            <p className="text-gray-600">No coupons found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="p-3">Code</th>
                    <th className="p-3">Discount</th>
                    <th className="p-3">Expiry</th>
                    <th className="p-3">Usage</th>
                    <th className="p-3">Minimum Order</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {coupons.map((coupon) => (
                    <tr key={coupon._id} className="border-b">
                      <td className="p-3 font-bold">{coupon.code}</td>
                      <td className="p-3">
                        {coupon.discountType === "percentage"
                          ? `${coupon.discountValue}%`
                          : formatMoney(coupon.discountValue)}
                        {coupon.maxDiscountAmount
                          ? ` (max ${formatMoney(coupon.maxDiscountAmount)})`
                          : ""}
                      </td>
                      <td className="p-3">
                        {new Date(coupon.expiryDate).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-3">
                        {coupon.usedCount}/{coupon.usageLimit}
                        <p className="text-xs text-gray-500">
                          {Math.max(0, coupon.usageLimit - coupon.usedCount)} remaining
                        </p>
                      </td>
                      <td className="p-3">
                        {formatMoney(coupon.minOrderAmount)}
                      </td>
                      <td className="p-3">
                        <span
                          className={
                            coupon.isActive
                              ? "rounded-full bg-green-100 px-3 py-1 text-green-700"
                              : "rounded-full bg-red-100 px-3 py-1 text-red-700"
                          }
                        >
                          {coupon.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(coupon)}
                            disabled={!coupon.isActive}
                            className="rounded bg-blue-600 px-3 py-2 text-white hover:bg-blue-700 disabled:opacity-40"
                          >
                            Edit
                          </button>

                          {coupon.isActive && (
                            <button
                              onClick={() => handleDeactivate(coupon._id)}
                              className="rounded bg-red-600 px-3 py-2 text-white hover:bg-red-700"
                            >
                              Deactivate
                            </button>
                          )}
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
