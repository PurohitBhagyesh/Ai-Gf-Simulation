"use client";

import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

interface MarkdownContentProps {
  content: string;
}

export function MarkdownContent({ content }: MarkdownContentProps) {
  return (
    <div className="prose-chat text-[15px] leading-[1.6] text-ink break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          p: ({ children }) => <p className="mb-2.5 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="mb-2.5 list-disc pl-5 last:mb-0 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-2.5 list-decimal pl-5 last:mb-0 space-y-1">{children}</ol>
          ),
          li: ({ children }) => <li>{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-2.5 border-l-2 border-salmon pl-3 text-ink-secondary">
              {children}
            </blockquote>
          ),
          code: ({ children, className }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-lg border border-hairline bg-page p-3 font-mono text-[13px] leading-relaxed text-ink">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-[13px] text-ink">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <pre className="my-2.5 overflow-x-auto">{children}</pre>,
          a: ({ href, children }) => {
            const safeHref =
              href && (href.startsWith("https://") || href.startsWith("http://"))
                ? href
                : undefined;
            if (!safeHref) return <span>{children}</span>;
            return (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-salmon underline-offset-2 hover:text-teal dark:hover:text-salmon"
              >
                {children}
              </a>
            );
          },
          strong: ({ children }) => (
            <strong className="font-semibold text-ink">{children}</strong>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
