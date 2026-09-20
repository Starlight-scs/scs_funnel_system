import type { Metadata } from "next";

function humanize(slug: string): string {
  return slug
    .split("-")
    .map((w) => (w.length <= 2 ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1)))
    .join(" ");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ campaign: string }>;
}): Promise<Metadata> {
  const { campaign } = await params;
  const title = humanize(campaign);
  const description = `${title} — There's a place for you here. Select the path that fits your situation and take the next step.`;
  return {
    title,
    description,
    openGraph: { title, description, images: ["/og.jpg"] },
    twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
  };
}

export default function CampaignLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
