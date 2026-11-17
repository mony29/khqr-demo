// Server-owned catalog. The client only ever sends a product id.
export const PRODUCTS: Record<string, { name: string; amount: number }> = {
  coffee: { name: 'Coffee', amount: 100 }, // KHR
}
