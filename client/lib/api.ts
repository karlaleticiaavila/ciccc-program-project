/** Public API base URL; never silently connect to localhost in production. */
export function getApiUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_URL;
  if (!value) throw new Error("NEXT_PUBLIC_API_URL is not configured");
  return value.replace(/\/+$/, "");
}
