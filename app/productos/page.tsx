"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Product = {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  price: number;
  stock: number;
  barcode: string | null;
  active: boolean;
  created_at: string;
};

export default function ProductosPage() {
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [barcode, setBarcode] = useState("");

  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getUser();

      if (!data.user) {
        router.push("/login");
        return;
      }

      setUserId(data.user.id);
      await fetchProducts();
      setLoading(false);
    };

    init();
  }, [router]);

  const fetchProducts = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
      return;
    }

    setProducts(data || []);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setCategory("");
    setPrice("");
    setStock("");
    setBarcode("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId) return;

    setSaving(true);
    setError("");
    setMessage("");

    const productData = {
      name: name.trim(),
      category: category.trim() || null,
      price: Number(price),
      stock: Number(stock),
      barcode: barcode.trim() || null,
    };

    if (!productData.name) {
      setError("El nombre del producto es obligatorio.");
      setSaving(false);
      return;
    }

    if (productData.price < 0 || Number.isNaN(productData.price)) {
      setError("El precio no puede ser negativo.");
      setSaving(false);
      return;
    }

    if (productData.stock < 0 || Number.isNaN(productData.stock)) {
      setError("El stock no puede ser negativo.");
      setSaving(false);
      return;
    }

    if (editingId) {
      const { error } = await supabase
        .from("products")
        .update(productData)
        .eq("id", editingId);

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      setMessage("Producto actualizado correctamente.");
    } else {
      const { error } = await supabase.from("products").insert({
        ...productData,
        user_id: userId,
      });

      if (error) {
        setError(error.message);
        setSaving(false);
        return;
      }

      setMessage("Producto agregado correctamente.");
    }

    resetForm();
    await fetchProducts();
    setSaving(false);
  };

  const handleEdit = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category || "");
    setPrice(String(product.price));
    setStock(String(product.stock));
    setBarcode(product.barcode || "");
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const toggleActive = async (product: Product) => {
    setError("");
    setMessage("");

    const { error } = await supabase
      .from("products")
      .update({ active: !product.active })
      .eq("id", product.id);

    if (error) {
      setError(error.message);
      return;
    }

    await fetchProducts();
  };

  const deleteProduct = async (id: string) => {
    const confirmar = confirm("¿Seguro que querés eliminar este producto?");

    if (!confirmar) return;

    setError("");
    setMessage("");

    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    await fetchProducts();
  };

  const filteredProducts = products.filter((product) => {
    const text = `${product.name} ${product.category || ""} ${
      product.barcode || ""
    }`.toLowerCase();

    return text.includes(search.toLowerCase());
  });

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Cargando productos...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
              Productos
            </h1>
            <p className="text-neutral-500">
              Agregá, editá y controlá los productos del kiosko.
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="bg-white border border-neutral-300 text-neutral-900 font-semibold px-4 py-2 rounded-xl hover:bg-neutral-50"

          >
            Volver al dashboard
          </button>
        </div>

        <section className="bg-white rounded-2xl shadow p-4 md:p-6 mb-6">
          <h2 className="text-xl font-bold text-neutral-900 mb-4">
            {editingId ? "Editar producto" : "Agregar producto"}
          </h2>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Nombre
              </label>
              <input
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                placeholder="Ej: Coca Cola 500ml"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Categoría
              </label>
              <input
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                placeholder="Ej: Bebidas"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Precio
              </label>
              <input
                type="number"
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                placeholder="Ej: 1800"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
                min="0"
                step="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Stock
              </label>
              <input
                type="number"
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                placeholder="Ej: 24"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
                min="0"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Código de barras
              </label>
              <input
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                placeholder="Opcional"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
              />
            </div>

            <div className="md:col-span-3 flex flex-col md:flex-row gap-3 md:items-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-neutral-900 text-white rounded-xl px-6 py-3 font-semibold hover:bg-neutral-800 disabled:opacity-60"
              >
                {saving
                  ? "Guardando..."
                  : editingId
                  ? "Guardar cambios"
                  : "Agregar producto"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="bg-neutral-200 text-neutral-900 rounded-xl px-6 py-3 font-semibold hover:bg-neutral-300"
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>

          {error && (
            <div className="mt-4 bg-red-100 text-red-700 rounded-xl px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {message && (
            <div className="mt-4 bg-green-100 text-green-700 rounded-xl px-4 py-3 text-sm">
              {message}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl shadow p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <h2 className="text-xl font-bold text-neutral-900">
                Lista de productos
              </h2>
              <p className="text-neutral-500">
                Total cargados: {products.length}
              </p>
            </div>

            <input
              className="w-full md:w-80 border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
              placeholder="Buscar producto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {filteredProducts.length === 0 ? (
            <div className="text-center py-10 text-neutral-500">
              No hay productos para mostrar.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-neutral-500">
                    <th className="py-3 pr-4">Producto</th>
                    <th className="py-3 pr-4">Categoría</th>
                    <th className="py-3 pr-4">Precio</th>
                    <th className="py-3 pr-4">Stock</th>
                    <th className="py-3 pr-4">Estado</th>
                    <th className="py-3 pr-4">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="border-b last:border-b-0">
                      <td className="py-4 pr-4 font-medium text-neutral-900">
                        <div>{product.name}</div>
                        {product.barcode && (
                          <div className="text-xs text-neutral-500">
                            Código: {product.barcode}
                          </div>
                        )}
                      </td>

                      <td className="py-4 pr-4 text-neutral-700">
                        {product.category || "-"}
                      </td>

                      <td className="py-4 pr-4 font-semibold text-neutral-900">
                        ${Number(product.price).toLocaleString("es-AR")}
                      </td>

                      <td className="py-4 pr-4 text-neutral-700">
                        {product.stock}
                      </td>

                      <td className="py-4 pr-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            product.active
                              ? "bg-green-100 text-green-700"
                              : "bg-neutral-200 text-neutral-600"
                          }`}
                        >
                          {product.active ? "Activo" : "Inactivo"}
                        </span>
                      </td>

                      <td className="py-4 pr-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700"
                          >
                            Editar
                          </button>

                          <button
                            onClick={() => toggleActive(product)}
                            className="bg-yellow-500 text-white px-3 py-2 rounded-lg hover:bg-yellow-600"
                          >
                            {product.active ? "Desactivar" : "Activar"}
                          </button>

                          <button
                            onClick={() => deleteProduct(product.id)}
                            className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700"
                          >
                            Eliminar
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