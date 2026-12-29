const GATEWAY = "http://sprite.internal/v1/gateway/list";
const cache = new Map<string, string>();

/** Finds the Sprites gateway URL for a provider. The gateway adds the API key. */
export async function gatewayUrl(provider: "deepgram" | "gemini") {
  const cached = cache.get(provider);
  if (cached) return cached;
  const res = await fetch(GATEWAY, { cache: "no-store" });
  if (!res.ok) throw new Error(`Connector lookup failed (${res.status})`);
  const { connections } = (await res.json()) as {
    connections: { provider: string; gateway_base_url: string }[];
  };
  const match = connections.find((c) => c.provider === provider);
  if (!match) throw new Error(`No ${provider} connector is set up for this Sprite`);
  cache.set(provider, match.gateway_base_url);
  return match.gateway_base_url;
}
