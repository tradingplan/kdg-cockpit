export function parseMarkdown(md: string): string {
  let html = "";
  const lines = md.split("\n");
  let inList = false;
  let inCode = false;

  for (let line of lines) {
    line = line.trimEnd();

    // Code blocks
    if (line.startsWith("```")) {
      if (inCode) {
        html += "</code></pre>\n";
        inCode = false;
      } else {
        html += "<pre class='bg-muted p-4 rounded-lg overflow-x-auto my-3 text-xs font-mono border border-border/60'><code>";
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      // Escape HTML chars
      const escaped = line
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      html += escaped + "\n";
      continue;
    }

    // List items
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      if (!inList) {
        html += "<ul class='list-disc pl-5 my-3 space-y-1.5'>\n";
        inList = true;
      }
      const itemContent = line.trim().substring(2);
      html += `<li>${parseInlineMarkdown(itemContent)}</li>\n`;
      continue;
    } else {
      if (inList) {
        html += "</ul>\n";
        inList = false;
      }
    }

    // Headings
    if (line.startsWith("### ")) {
      html += `<h4 class="text-sm font-semibold mt-4 mb-1.5 text-foreground/90">${parseInlineMarkdown(line.substring(4))}</h4>\n`;
      continue;
    }
    if (line.startsWith("## ")) {
      html += `<h3 class="text-base font-bold border-b border-border/40 pb-1 mt-5 mb-2.5 text-foreground">${parseInlineMarkdown(line.substring(3))}</h3>\n`;
      continue;
    }
    if (line.startsWith("# ")) {
      html += `<h2 class="text-lg font-extrabold mt-6 mb-3 text-primary">${parseInlineMarkdown(line.substring(2))}</h2>\n`;
      continue;
    }

    // Horizontal rule
    if (line === "---") {
      html += '<hr class="my-5 border-border/40" />\n';
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      continue;
    }

    // Paragraph
    html += `<p class="my-2 leading-relaxed text-xs md:text-sm text-foreground/80">${parseInlineMarkdown(line)}</p>\n`;
  }

  if (inList) {
    html += "</ul>\n";
  }
  if (inCode) {
    html += "</code></pre>\n";
  }

  return html;
}

function parseInlineMarkdown(text: string): string {
  return text
    // Bold
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    // Inline code
    .replace(/`(.*?)`/g, "<code class='bg-muted px-1.5 py-0.5 rounded text-xs font-mono border border-border/40'>$1</code>")
    // Links
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" class="text-primary hover:underline font-medium inline-flex items-center gap-0.5" target="_blank" rel="noopener noreferrer">$1</a>');
}
