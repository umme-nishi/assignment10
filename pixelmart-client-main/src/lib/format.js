export function formatTk(amount) {
  const num = Number(amount || 0);
  return `৳${num.toLocaleString("en-IN")}`;
}
