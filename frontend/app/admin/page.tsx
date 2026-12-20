
"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface Overview {
  totalProducts: number;
  totalCustomers: number;
  totalOrders: number;
  cancelledOrders: number;
  activeOrders: number;
  totalOrderValue: number;
  deliveredSalesValue: number;
  paidRevenue: number;
  averageOrderValue: number;
  lowStockProducts: number;
}

interface Sale {
  _id: string;
  totalOrders: number;
  cancelledOrders: number;
  salesValue: number;
  deliveredSalesValue: number;
  paidRevenue: number;
}

interface BestSeller {
  _id: string;
  productName: string;
  unitsSold: number;
  salesValue: number;
}

export default function AdminDashboard() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [sales, setSales] = useState<Sale[]>([]);
  const [bestSellers, setBestSellers] = useState<BestSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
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

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [overviewResponse, salesResponse, productsResponse] =
          await Promise.all([
            fetch(`${API_URL}/analytics/overview`, { headers }),
            fetch(`${API_URL}/analytics/sales`, { headers }),
            fetch(`${API_URL}/analytics/best-selling-products`, { headers }),
          ]);

        const overviewData = await overviewResponse.json();
        const salesData = await salesResponse.json();
        const productsData = await productsResponse.json();

        if (
          !overviewResponse.ok ||
          !salesResponse.ok ||
          !productsResponse.ok
        ) {
          throw new Error("Unable to load dashboard information.");
        }

        setOverview(overviewData.overview || overviewData);
        setSales(salesData.sales || []);
        setBestSellers(productsData.products || []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const formatMoney = (amount: number) =>
    `₹${(amount || 0).toLocaleString("en-IN")}`;

  const statCards = overview
    ? [
        { label: "Total Products", value: overview.totalProducts, icon: "📦" },
        { label: "Total Customers", value: overview.totalCustomers, icon: "👥" },
        { label: "Total Orders", value: overview.totalOrders, icon: "🛒" },
        { label: "Cancelled Orders", value: overview.cancelledOrders, icon: "❌" },
        { label: "Active Orders", value: overview.activeOrders, icon: "🚚" },
        { label: "Low Stock Products", value: overview.lowStockProducts, icon: "⚠️" },
      ]
    : [];

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-600">Loading admin dashboard...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-5 py-10 text-gray-900">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-purple-700">ShopSphere Admin</p>
            <h1 className="mt-2 text-3xl font-extrabold">Dashboard</h1>
            <p className="mt-2 text-gray-500">
              Overview of your store performance.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a href="/" className="rounded-full border px-5 py-2 font-semibold">
              View Store
            </a>

            <a
              href="/admin/products"
              className="rounded-full bg-purple-700 px-5 py-2 font-semibold text-white"
            >
              Manage Products
            </a>

            <a
              href="/admin/coupons"
              className="rounded-full bg-purple-700 px-5 py-2 font-semibold text-white"
            >
              Manage Coupons
            </a>
<a
  href="/admin/customers"
  className="rounded-full bg-purple-700 px-5 py-2 font-semibold text-white"
>
  Manage Customers
</a>
            <button
              onClick={() => {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                window.location.href = "/login";
              }}
              className="rounded-full bg-red-600 px-5 py-2 font-semibold text-white"
            >
              Logout
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-8 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {overview && (
          <>
            <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {statCards.map((card) => (
                <div key={card.label} className="rounded-2xl bg-white p-6 shadow-sm">
                  <p className="text-3xl">{card.icon}</p>
                  <p className="mt-4 text-sm text-gray-500">{card.label}</p>
                  <p className="mt-2 text-3xl font-bold">{card.value}</p>
                </div>
              ))}
            </section>

            <section className="mt-8 grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-gray-500">Total Order Value</p>
                <p className="mt-2 text-3xl font-extrabold">
                  {formatMoney(overview.totalOrderValue)}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-gray-500">Delivered Sales</p>
                <p className="mt-2 text-3xl font-extrabold text-green-700">
                  {formatMoney(overview.deliveredSalesValue)}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-gray-500">Paid Revenue</p>
                <p className="mt-2 text-3xl font-extrabold">
                  {formatMoney(overview.paidRevenue)}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <p className="text-gray-500">Average Order Value</p>
                <p className="mt-2 text-3xl font-extrabold">
                  {formatMoney(overview.averageOrderValue)}
                </p>
              </div>
            </section>

            <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Date-wise Sales</h2>

              {sales.length === 0 ? (
                <p className="mt-5 text-gray-500">No sales data available.</p>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead>
                      <tr className="border-b text-gray-500">
                        <th className="py-3">Date</th>
                        <th className="py-3">Orders</th>
                        <th className="py-3">Cancelled</th>
                        <th className="py-3">Sales</th>
                        <th className="py-3">Delivered Sales</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sales.map((sale) => (
                        <tr key={sale._id} className="border-b">
                          <td className="py-4">{sale._id}</td>
                          <td className="py-4">{sale.totalOrders}</td>
                          <td className="py-4">{sale.cancelledOrders}</td>
                          <td className="py-4">{formatMoney(sale.salesValue)}</td>
                          <td className="py-4">{formatMoney(sale.deliveredSalesValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold">Best-Selling Products</h2>

              {bestSellers.length === 0 ? (
                <p className="mt-5 text-gray-500">No sales data available.</p>
              ) : (
                <div className="mt-5 space-y-4">
                  {bestSellers.map((product) => (
                    <div
                      key={product._id}
                      className="flex flex-wrap justify-between gap-3 border-b pb-4"
                    >
                      <div>
                        <p className="font-semibold">{product.productName}</p>
                        <p className="mt-1 text-sm text-gray-500">
                          {product.unitsSold} units sold
                        </p>
                      </div>
                      <p className="font-bold">
                        {formatMoney(product.salesValue)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
