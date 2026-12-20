
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Customer {
  _id: string;
  name: string;
  email: string;
  totalOrders: number;
  createdAt: string;
}

interface CustomerResponse {
  success: boolean;
  customers: Customer[];
  totalCustomers: number;
  totalPages: number;
  currentPage: number;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [totalCustomers, setTotalCustomers] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (!token || !savedUser) {
      window.location.href = "/login";
      return;
    }

    try {
      const user = JSON.parse(savedUser);

      if (user.role !== "admin") {
        window.location.href = "/";
        return;
      }
    } catch {
      window.location.href = "/login";
      return;
    }

    const controller = new AbortController();

    const fetchCustomers = async () => {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "10",
          search,
        });

        const response = await fetch(
          `${API_URL}/customers?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data: CustomerResponse = await response.json();

        if (!response.ok) {
          throw new Error("Unable to load customers.");
        }

        setCustomers(data.customers || []);
        setTotalCustomers(data.totalCustomers || 0);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCustomers();

    return () => controller.abort();
  }, [page, search]);

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-purple-700">ShopSphere Admin</p>
            <h1 className="mt-2 text-3xl font-extrabold">
              Customer Management
            </h1>
            <p className="mt-2 text-gray-500">
              View registered customers and their order activity.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/admin"
              className="rounded-full border border-gray-300 px-5 py-2 font-semibold"
            >
              Dashboard
            </a>
            <a
              href="/"
              className="rounded-full border border-gray-300 px-5 py-2 font-semibold"
            >
              View Store
            </a>
          </div>
        </div>

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Total Registered Customers</p>
          <p className="mt-2 text-3xl font-extrabold text-purple-700">
            {totalCustomers}
          </p>
        </section>

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold">All Customers</h2>

            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name or email..."
              className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:border-purple-600 sm:max-w-sm"
            />
          </div>

          {error && (
            <p className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">
              {error}
            </p>
          )}

          {loading ? (
            <p className="py-10 text-center text-gray-500">
              Loading customers...
            </p>
          ) : customers.length === 0 ? (
            <p className="py-10 text-center text-gray-500">
              No customers found.
            </p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="py-3">Customer</th>
                    <th className="py-3">Email</th>
                    <th className="py-3">Total Orders</th>
                    <th className="py-3">Registered On</th>
                  </tr>
                </thead>

                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer._id} className="border-b last:border-0">
                      <td className="py-4 font-semibold">{customer.name}</td>
                      <td className="py-4">{customer.email}</td>
                      <td className="py-4">
                        <span className="rounded-full bg-purple-50 px-3 py-1 font-semibold text-purple-700">
                          {customer.totalOrders}
                        </span>
                      </td>
                      <td className="py-4 text-gray-600">
                        {formatDate(customer.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border px-4 py-2 font-semibold disabled:opacity-40"
              >
                Previous
              </button>

              <p className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </p>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border px-4 py-2 font-semibold disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
