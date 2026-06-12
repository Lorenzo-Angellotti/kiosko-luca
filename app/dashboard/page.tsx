"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

export default function DashboardPage() {
  const router = useRouter();

  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.push("/login");
        return;
      }

      setEmail(data.user.email ?? null);
      setLoading(false);
    };

    checkUser();
  }, [router]);

  const logout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Cargando...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow p-6 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
              Panel del Kiosko
            </h1>
            <p className="text-neutral-500 mt-1">
              Sesión iniciada: {email}
            </p>
          </div>

          <button
            onClick={logout}
            className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 font-semibold"
          >
            Cerrar sesión
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="bg-white rounded-2xl shadow p-6">
            <h2 className="text-xl font-bold text-neutral-900">Productos</h2>
            <p className="text-neutral-500 mt-2">
              Agregar, editar y controlar precios y stock.
            </p>

            <button
              onClick={() => router.push("/productos")}
              className="mt-4 w-full bg-neutral-900 text-white px-4 py-3 rounded-xl font-semibold hover:bg-neutral-800"
            >
              Ir a productos
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow p-6">
            <h2 className="text-xl font-bold text-neutral-900">Nueva venta</h2>
            <p className="text-neutral-500 mt-2">
              Registrar ventas del día y descontar stock.
            </p>

            <button
              onClick={() => router.push("/nueva-venta")}
              className="mt-4 w-full bg-green-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-green-700"
            >
              Cargar venta
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow p-6">
            <h2 className="text-xl font-bold text-neutral-900">Libro diario</h2>
            <p className="text-neutral-500 mt-2">
              Ver el historial de ventas por fecha.
            </p>

            <button
              onClick={() => router.push("/libro-diario")}
              className="mt-4 w-full bg-blue-600 text-white px-4 py-3 rounded-xl font-semibold hover:bg-blue-700"
            >
              Ver libro diario
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}