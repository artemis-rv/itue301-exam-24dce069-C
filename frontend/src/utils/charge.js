// Same rule as the server: ₹50 + ₹20 per kg, ×1.5 for express, rounded.
// Used only for the live estimate. The server always calculates the real charge.
export function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(base * multiplier);
}
