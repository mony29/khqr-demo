import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { CreateOrder } from "../lib/api";

export default function CheckoutPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCheckout() {
    setLoading(true);
    setError("");
    try {
      const order = await CreateOrder("coffee");
      navigate(`/qr/${order.id}`);
    } catch {
      setError("Something went wrong. Is the API running?");
      setLoading(false);
    }
  }

  return (
    <section id="center">
      <h2>Coffee</h2>
      <button type="button" onClick={handleCheckout} disabled={loading}>
        {loading ? "Creating order..." : "Checkout"}
      </button>
      {error && <p>{error}</p>}
    </section>
  );
}
