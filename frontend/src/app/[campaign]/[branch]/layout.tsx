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
  params: Promise<{ campaign: string; branch: string }>;
}): Promise<Metadata> {
  const { campaign, branch } = await params;
  const branchTitle = humanize(branch);
  const campaignTitle = humanize(campaign);
  const title = `${branchTitle} — ${campaignTitle}`;
  const description = `${branchTitle}: take the next step with ${campaignTitle}. Start your personalized assessment today.`;
  return {
    title,
    description,
    openGraph: { title, description },
    twitter: { title, description },
  };
}

export default function BranchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
