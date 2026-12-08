// Charge rule: ₹50 + ₹20 per kg, ×1.5 for express, rounded to the nearest rupee.
// Example: 2 kg express = (50 + 40) × 1.5 = ₹135
function calculateCharge(weightKg, serviceType) {
  const base = 50 + 20 * weightKg;
  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round(base * multiplier);
}

module.exports = calculateCharge;
