import { createFileRoute } from "@tanstack/react-router";

// Neutral checkout slugs: the landing page never exposes the real checkout URLs.
const CHECKOUTS: Record<string, string> = {
  starter: "https://pay.hotmart.com/F108493992L?checkoutMode=10",
  manifester: "https://pay.hotmart.com/S108548237J?checkoutMode=10",
  library: "https://pay.hotmart.com/F108548530Q?checkoutMode=10",
};

export const Route = createFileRoute("/go/$slug")({
  server: {
    handlers: {
      GET: ({ request, params }) => {
        const target = CHECKOUTS[params.slug];
        if (!target) return Response.redirect(new URL("/", request.url).toString(), 302);
        const dest = new URL(target);
        new URL(request.url).searchParams.forEach((v, k) => dest.searchParams.set(k, v));
        return new Response(null, {
          status: 302,
          headers: {
            Location: dest.toString(),
            "Referrer-Policy": "no-referrer",
            "Cache-Control": "no-store",
          },
        });
      },
    },
  },
});
