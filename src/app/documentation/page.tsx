import fs from 'fs';
import path from 'path';
import { PublicHeader } from '@/components/public/header';
import { PublicFooter } from '@/components/public/footer';

export default function DocumentationPage() {
  const readmePath = path.join(process.cwd(), 'README.md');
  const readmeContent = fs.readFileSync(readmePath, 'utf8');

  // Basic markdown to HTML conversion for headings, lists, and paragraphs
  const htmlContent = readmeContent
    .replace(/^# (.*$)/gim, '<h1 class="text-4xl font-headline font-bold mt-8 mb-4">$1</h1>')
    .replace(/^## (.*$)/gim, '<h2 class="text-3xl font-headline font-bold mt-6 mb-3">$1</h2>')
    .replace(/^### (.*$)/gim, '<h3 class="text-2xl font-headline font-bold mt-4 mb-2">$1</h3>')
    .replace(/^#### (.*$)/gim, '<h4 class="text-xl font-headline font-bold mt-2 mb-1">$1</h4>')
    // Bold and Italic
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-primary hover:underline" target="_blank" rel="noopener noreferrer">$1</a>')
    // Code blocks
    .replace(/```(.*?)\n([\s\S]*?)```/gim, '<pre class="bg-secondary p-4 rounded-md overflow-x-auto text-sm my-4"><code>$2</code></pre>')
    // Inline code
    .replace(/`(.*?)`/g, '<code class="bg-secondary px-1 py-0.5 rounded-sm text-sm">$1</code>')
    // Lists
    .replace(/^\* (.*$)/gim, '<li class="ml-6">$1</li>')
    .replace(/^\- (.*$)/gim, '<li class="ml-6">$1</li>')
    .replace(/(<li>.*<\/li>)/gis, '<ul class="list-disc pl-6 my-4">$1</ul>')
     // Tables
    .replace(
      /\|(.*?)\|\n\|(.*?)\|([\s\S]*?)(?=\n\n|\n$)/g,
      (match, header, separator, body) => {
        const headerRow = `<thead><tr class="border-b">${header
          .split('|')
          .slice(1, -1)
          .map(h => `<th class="p-2 text-left font-semibold">${h.trim()}</th>`)
          .join('')}</tr></thead>`;
        const bodyRows = body
          .trim()
          .split('\n')
          .map(row => {
            return `<tr class="border-b">${row
              .split('|')
              .slice(1, -1)
              .map(d => `<td class="p-2 align-top">${d.trim()}</td>`)
              .join('')}</tr>`;
          })
          .join('');
        return `<div class="overflow-x-auto my-4"><table class="w-full border-collapse border rounded-lg">${headerRow}<tbody>${bodyRows}</tbody></table></div>`;
      }
    )
    // Paragraphs - wrap lines that aren't headings, lists or part of other elements in <p>
    .split('\n')
    .map(line => {
      if (line.trim().length === 0) return '';
      if (line.match(/^(<h[1-4]|<li|<ul|<table|<thead|<tbody|<tr|<td|<th|<div|<pre|<code)/)) {
        return line;
      }
      return `<p class="my-2 leading-relaxed">${line}</p>`;
    })
    .join('\n')
    .replace(/<\/p>\n<p/g, '</p><p'); // Clean up extra spaces between paragraphs


  return (
    <div id="documentation-page" className="flex flex-col min-h-screen bg-background">
      <PublicHeader />
      <main className="flex-grow">
        <div className="container mx-auto px-4 py-8 md:py-16">
          <article className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: htmlContent }} />
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}