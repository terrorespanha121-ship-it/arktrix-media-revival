import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import pageHtml from "@/site/page.html?raw";
import pageScripts from "@/site/page-scripts.txt?raw";

const TITLE = "Realifestation – The Only Spell Book You'll Ever Need";
const DESC =
  "200+ spells for love, money, protection and luck in one physical book, plus up to 5 free gifts and the Coven Vault.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "stylesheet", href: "/site/theme.css" }],
  }),
  component: Index,
});

const BODY_CLASSES = ["color-1", "animate--hover-vertical-lift", "h1-heading-font", "h2-heading-font"];

function Index() {
  useEffect(() => {
    document.body.classList.add(...BODY_CLASSES);
    document.body.dataset["buttonRadius"] = "0";
    // Run the page's original interactive scripts (countdowns, gallery, bundles, FAQ).
    const el = document.createElement("script");
    el.textContent = pageScripts;
    document.body.appendChild(el);
    document.querySelectorAll<HTMLVideoElement>(".rfx-page video").forEach((v) => {
      v.muted = true;
      void v.play().catch(() => {});
    });
    return () => {
      el.remove();
      document.body.classList.remove(...BODY_CLASSES);
    };
  }, []);

  return <div className="rfx-page" dangerouslySetInnerHTML={{ __html: pageHtml }} />;
}
