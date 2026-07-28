import fs from "fs/promises";
import path from "path";
import { HelpClient } from "@/components/help-client";
import { parseMarkdown } from "@/lib/markdown";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ article?: string }>;
}

export default async function HelpPage({ searchParams }: PageProps) {
  const resolvedSearchParams = await searchParams;
  const helpDocsDir = path.join(process.cwd(), "help-docs");

  // Ensure the directory exists
  await fs.mkdir(helpDocsDir, { recursive: true });

  // Read all files
  const filenames = await fs.readdir(helpDocsDir);
  const mdFiles = filenames.filter((f) => f.endsWith(".md")).sort();

  const articles = [];

  for (const filename of mdFiles) {
    const slug = filename.replace(/\.md$/, "");
    const filePath = path.join(helpDocsDir, filename);
    const content = await fs.readFile(filePath, "utf-8");

    // Extract title from the first "# Heading" or use file slug
    const titleLine = content.split("\n").find((line) => line.startsWith("# "));
    const title = titleLine ? titleLine.replace(/^# /, "").trim() : slug;

    articles.push({
      slug,
      title,
      content,
    });
  }

  const activeSlug = resolvedSearchParams.article || (articles[0]?.slug ?? "");
  const activeArticle = articles.find((a) => a.slug === activeSlug) || null;

  let activeHtml = "";
  if (activeArticle) {
    activeHtml = parseMarkdown(activeArticle.content);
  }

  const activeArticleWithHtml = activeArticle
    ? {
        ...activeArticle,
        html: activeHtml,
      }
    : null;

  return (
    <HelpClient
      articles={articles.map((a) => ({ slug: a.slug, title: a.title }))}
      activeArticle={activeArticleWithHtml}
    />
  );
}
