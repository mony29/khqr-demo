export type OrderStaus = "pending" | "paid" | "expires";

export type Order = {
  id: string;
  name: string;
  amount: number;
  qr: string;
  status: OrderStaus;
  expiresAt: number;
};

export async function CreateOrder(productId: string): Promise<Order> {
  const res = await fetch("/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ productId }),
  });
  if (!res.ok) {
    throw new Error("Cannot create order");
  }
  return res.json();
}

// export async function fetchOrder(id: string): Promise<Order> {
//   const res = await fetch(`/api/orders/${id}`);
//   if (res.ok) {
//     throw new Error("Order not found");
//   }
//   return res.json();
// }

export class NotFoundError extends Error {}

export async function fetchOrder(id: string): Promise<Order> {
  const res = await fetch(`/api/orders/${id}`)
  if (res.status === 404) throw new NotFoundError()
  if (!res.ok) throw new Error('Request failed')
  return res.json()
}