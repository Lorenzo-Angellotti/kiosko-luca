"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

type Product = {
  id: string;
  name: string;
  category: string | null;
  price: number;
  stock: number;
  active: boolean;
};

type CartItem = {
  product_id: string | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
};

export default function NuevaVentaPage() {
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [selectedProductId, setSelectedProductId] = useState("");
  const [quantity, setQuantity] = useState("1");

  const [manualName, setManualName] = useState("");
  const [manualPrice, setManualPrice] = useState("");
  const [manualQuantity, setManualQuantity] = useState("1");

  const [paymentMethod, setPaymentMethod] = useState("efectivo");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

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
      .select("id, name, category, price, stock, active")
      .eq("active", true)
      .order("name", { ascending: true });

    if (error) {
      setError(error.message);
      return;
    }

    setProducts(data || []);
  };

  const total = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cart]);

  const addProductToCart = () => {
    setError("");
    setMessage("");

    const product = products.find((p) => p.id === selectedProductId);
    const qty = Number(quantity);

    if (!product) {
      setError("Seleccioná un producto.");
      return;
    }

    if (!qty || qty <= 0) {
      setError("La cantidad debe ser mayor a 0.");
      return;
    }

    const currentQtyInCart = cart
      .filter((item) => item.product_id === product.id)
      .reduce((acc, item) => acc + item.quantity, 0);

    if (currentQtyInCart + qty > product.stock) {
      setError(`No hay stock suficiente. Stock actual: ${product.stock}`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product_id === product.id);

      if (existing) {
        return prev.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity: item.quantity + qty,
                subtotal: (item.quantity + qty) * item.unit_price,
              }
            : item
        );
      }

      return [
        ...prev,
        {
          product_id: product.id,
          product_name: product.name,
          quantity: qty,
          unit_price: Number(product.price),
          subtotal: qty * Number(product.price),
        },
      ];
    });

    setSelectedProductId("");
    setQuantity("1");
  };

  const addManualItem = () => {
    setError("");
    setMessage("");

    const qty = Number(manualQuantity);
    const price = Number(manualPrice);

    if (!manualName.trim()) {
      setError("Escribí el nombre del producto manual.");
      return;
    }

    if (!qty || qty <= 0) {
      setError("La cantidad manual debe ser mayor a 0.");
      return;
    }

    if (Number.isNaN(price) || price < 0) {
      setError("El precio manual no puede ser negativo.");
      return;
    }

    setCart((prev) => [
      ...prev,
      {
        product_id: null,
        product_name: manualName.trim(),
        quantity: qty,
        unit_price: price,
        subtotal: qty * price,
      },
    ]);

    setManualName("");
    setManualPrice("");
    setManualQuantity("1");
  };

  const removeItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const saveSale = async () => {
    if (!userId) return;

    setError("");
    setMessage("");

    if (cart.length === 0) {
      setError("Agregá al menos un producto a la venta.");
      return;
    }

    setSaving(true);

    const { data: sale, error: saleError } = await supabase
      .from("sales")
      .insert({
        user_id: userId,
        total,
        payment_method: paymentMethod,
        notes: notes.trim() || null,
      })
      .select("id")
      .single();

    if (saleError || !sale) {
      setError(saleError?.message || "No se pudo guardar la venta.");
      setSaving(false);
      return;
    }

    const itemsToInsert = cart.map((item) => ({
      sale_id: sale.id,
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
    }));

    const { error: itemsError } = await supabase
      .from("sale_items")
      .insert(itemsToInsert);

    if (itemsError) {
      await supabase.from("sales").delete().eq("id", sale.id);
      setError(itemsError.message);
      setSaving(false);
      return;
    }

    for (const item of cart) {
      if (!item.product_id) continue;

      const product = products.find((p) => p.id === item.product_id);
      if (!product) continue;

      await supabase
        .from("products")
        .update({
          stock: product.stock - item.quantity,
        })
        .eq("id", item.product_id);
    }

    setCart([]);
    setNotes("");
    setPaymentMethod("efectivo");
    await fetchProducts();

    setMessage("Venta guardada correctamente.");
    setSaving(false);
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p>Cargando venta...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-100 p-4 md:p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-neutral-900">
              Nueva venta
            </h1>
            <p className="text-neutral-500">
              Cargá los productos vendidos y guardalos en el libro diario.
            </p>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
           className="bg-white border border-neutral-300 text-neutral-900 font-semibold px-4 py-2 rounded-xl hover:bg-neutral-50"

          >
            Volver al dashboard
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <section className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow p-4 md:p-6">
              <h2 className="text-xl font-bold text-neutral-900 mb-4">
                Agregar producto cargado
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Producto
                  </label>

                  <select
                    className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900"
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                  >
                    <option value="">Seleccionar producto</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.name} - ${Number(product.price).toLocaleString("es-AR")} - Stock: {product.stock}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Cantidad
                  </label>

                  <input
                    type="number"
                    min="1"
                    className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={addProductToCart}
                    className="w-full bg-neutral-900 text-white font-bold rounded-xl px-6 py-3 hover:bg-neutral-800"
                  >
                    Agregar
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow p-4 md:p-6">
              <h2 className="text-xl font-bold text-neutral-900 mb-4">
                Agregar venta manual
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Detalle
                  </label>

                  <input
                    className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                    placeholder="Ej: Caramelos varios"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Precio
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                    placeholder="Ej: 1500"
                    value={manualPrice}
                    onChange={(e) => setManualPrice(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Cantidad
                  </label>

                  <input
                    type="number"
                    min="1"
                    className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                    value={manualQuantity}
                    onChange={(e) => setManualQuantity(e.target.value)}
                  />
                </div>

                <div className="md:col-span-4">
                  <button
                    type="button"
                    onClick={addManualItem}
                    className="bg-blue-600 text-white font-bold rounded-xl px-6 py-3 hover:bg-blue-700"
                  >
                    Agregar manual
                  </button>
                </div>
              </div>
            </div>
          </section>

          <aside className="bg-white rounded-2xl shadow p-4 md:p-6 h-fit">
            <h2 className="text-xl font-bold text-neutral-900 mb-4">
              Resumen de venta
            </h2>

            {cart.length === 0 ? (
              <p className="text-neutral-500">Todavía no agregaste productos.</p>
            ) : (
              <div className="space-y-3">
                {cart.map((item, index) => (
                  <div
                    key={index}
                    className="border border-neutral-200 rounded-xl p-3"
                  >
                    <div className="flex justify-between gap-3">
                      <div>
                        <p className="font-semibold text-neutral-900">
                          {item.product_name}
                        </p>
                        <p className="text-sm text-neutral-500">
                          {item.quantity} x ${item.unit_price.toLocaleString("es-AR")}
                        </p>
                      </div>

                      <button
                        onClick={() => removeItem(index)}
                        className="text-red-600 text-sm font-semibold"
                      >
                        Quitar
                      </button>
                    </div>

                    <p className="text-right font-bold mt-2">
                      ${item.subtotal.toLocaleString("es-AR")}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="border-t mt-5 pt-5">
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Método de pago
              </label>

              <select
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 outline-none focus:ring-2 focus:ring-neutral-900"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="efectivo">Efectivo</option>
                <option value="transferencia">Transferencia</option>
                <option value="mercadopago">Mercado Pago</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="cuenta_corriente">Cuenta corriente</option>
                <option value="otro">Otro</option>
              </select>

              <label className="block text-sm font-medium text-neutral-700 mb-1 mt-4">
                Nota
              </label>

              <textarea
                className="w-full border border-neutral-300 rounded-xl px-4 py-3 text-neutral-900 placeholder:text-neutral-500 outline-none focus:ring-2 focus:ring-neutral-900"
                placeholder="Opcional"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />

              <div className="flex justify-between items-center mt-5">
                <span className="text-neutral-500">Total</span>
                <span className="text-3xl font-bold text-neutral-900">
                  ${total.toLocaleString("es-AR")}
                </span>
              </div>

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

              <button
                onClick={saveSale}
                disabled={saving || cart.length === 0}
                className="w-full mt-5 bg-green-600 text-white font-bold rounded-xl px-6 py-4 hover:bg-green-700 disabled:opacity-60"
              >
                {saving ? "Guardando..." : "Guardar venta"}
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}