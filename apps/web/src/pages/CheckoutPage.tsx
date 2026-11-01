import { useNavigate } from "react-router-dom";
import { PRODUCT } from "../config";

export default function CheckoutPage() {
  const navigate = useNavigate();

  return (
    <section id="center">
      <h2>{PRODUCT.name}: {PRODUCT.amount} KHR</h2>
      <button
        type="button"
        className="counter"
        onClick={() => navigate('/qr', { state: { name: PRODUCT.name, amount: PRODUCT.amount } })}
      >
        Checkout
      </button>
    </section>
  )
}