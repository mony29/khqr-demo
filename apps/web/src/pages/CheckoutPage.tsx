import { useNavigate } from "react-router-dom";

export default function CheckoutPage() {
  const navigate = useNavigate();

  return (
    <section id="center">
      <button type="button" className="counter" onClick={() => navigate("/qr")}>
        Checkout
      </button>
    </section>
  )
}