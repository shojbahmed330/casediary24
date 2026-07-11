import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/vapid-public-key")({
  server: {
    handlers: {
      GET: async () => {
        const key = process.env.VAPID_PUBLIC_KEY ?? "";
        return new Response(JSON.stringify({ publicKey: key }), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "cache-control": "public, max-age=3600",
          },
        });
      },
    },
  },
});