"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type SaleItem = {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

type Sale = {
  id: string;
  total: number;
  payment_method: string;
  notes: string | null;
  created_at: string;
  sale_items: SaleItem[];
};

export default function LibroDiarioPage() {
  const router = useRouter();

  const today = new Date().toISOString().slice(0, 10);

  const [sales, setSales] = useState<Sale[]>([]);
  const [selectedDate, setSelectedDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.push("/login");
        return;
      }

      await fetchSales(selectedDate);
      setLoading(false);
    };

    init();
  }, [router]);

  useEffect(() => {
    fetchSales(selectedDate);
  }, [selectedDate]);

  const fetchSales = async (date: string) => {
    setError("");

    const start = new Date(`${date}T00:00:00`);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const { data, error } = await supabase
      .from("sales")
      .select(
        `
        id,
        total,
        payment_method,
        notes,
        created_at,
        sale_items (
          id,
          product_name,
          quantity,
          unit_price,
          subtotal
        )
      `
      )
      .gte("created_at", start.toISOString())
      .lt("created_at", end.toISOString())
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setSales((data as Sale[]) || []);
  };

  const totalDelDia = useMemo(() => {
    return sales.reduce((acc, sale) => acc + Number(sale.total), 0);
  }, [sales]);

  const cantidadVentas = sales.length;

  const paymentLabel = (method: string) => {
    const labels: Record<string, string> = {
      efectivo: "Efectivo",
      transferencia: "Transferencia",
      mercadopago: "Mercado Pago",
      tarjeta: "Tarjeta",
      cuenta_corriente: "Cuenta corriente",
      otro: "Otro",
    };

    return labels[method] || method;
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString("es-AR", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Cargando libro diario...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
              Libro diario
            </h1>
            <p className="text-neutral-500">
              Consultá las ventas cargadas por fecha.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-3">
            <button
              onClick={() => router.push("/nueva-venta")}
              className="bg-green-600 text-white px-4 py-2 rounded-xl font-semibold hover:bg-green-700"
            >
              Nueva venta
            </button>

            <button
              onClick={() => router.push("/dashboard")}
              className="bg-white border border-neutral-300 text-neutral-900 font-semibold px-4 py-2 rounded-xl hover:bg-neutral-50"

            >
              Volver al dashboard
            </button>
          </div>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-2xl shadow p-5">
            <p className="text-neutral-500">Total vendido</p>
            <h2 className="text-3xl font-bold text-neutral-900 mt-2">
              ${totalDelDia.toLocaleString("es-AR")}
            </h2>
          </div>

          <div className="bg-white rounded-2xl shadow p-5">
            <p className="text-neutral-500">Cantidad de ventas</p>
            <h2 className="text-3xl font-bold text-neutral-900 mt-2">
              {cantidadVentas}
            </h2>
          </div>

          <div className="bg-white rounded-2xl shadow p-5">
            <label className="block text-neutral-500 mb-2">
              Fecha
            </label>

            <input
              type="date"
              className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        </section>

        {error && (
          <div className="bg-red-100 text-red-700 rounded-xl px-4 py-3 text-sm mb-6">
            {error}
          </div>
        )}

        <section className="bg-white rounded-2xl shadow p-4 md:p-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">
            Ventas del día
          </h2>

          {sales.length === 0 ? (
            <div className="text-center py-10 text-neutral-500">
              No hay ventas cargadas para esta fecha.
            </div>
          ) : (
            <div className="space-y-4">
              {sales.map((sale) => (
                <div
                  key={sale.id}
                  className="border border-neutral-200 rounded-2xl p-4"
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-neutral-900">
                        Venta - {formatDateTime(sale.created_at)}
                      </h3>

                      <p className="text-sm text-neutral-500 mt-1">
                        Pago: {paymentLabel(sale.payment_method)}
                      </p>

                      {sale.notes && (
                        <p className="text-sm text-neutral-600 mt-1">
                          Nota: {sale.notes}
                        </p>
                      )}
                    </div>

                    <div className="text-left md:text-right">
                      <p className="text-neutral-500 text-sm">Total</p>
                      <p className="text-2xl font-bold text-neutral-900">
                        ${Number(sale.total).toLocaleString("es-AR")}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b text-left text-neutral-500">
                          <th className="py-2 pr-4">Producto</th>
                          <th className="py-2 pr-4">Cantidad</th>
                          <th className="py-2 pr-4">Precio</th>
                          <th className="py-2 pr-4">Subtotal</th>
                        </tr>
                      </thead>

                      <tbody>
                        {sale.sale_items.map((item) => (
                          <tr key={item.id} className="border-b last:border-b-0">
                            <td className="py-3 pr-4 font-medium text-neutral-900">
                              {item.product_name}
                            </td>

                            <td className="py-3 pr-4">
                              {item.quantity}
                            </td>

                            <td className="py-3 pr-4">
                              ${Number(item.unit_price).toLocaleString("es-AR")}
                            </td>

                            <td className="py-3 pr-4 font-semibold">
                              ${Number(item.subtotal).toLocaleString("es-AR")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}