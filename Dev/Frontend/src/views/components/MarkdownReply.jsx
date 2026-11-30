import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// Raw HTML is intentionally disabled. Markdown's default URL sanitizer also
// prevents script URLs; remote images are omitted from care conversations.
export default function MarkdownReply({ children }) {
  return (
    <div className="markdown-reply">
      <Markdown remarkPlugins={[remarkGfm]} skipHtml
        components={{
          img: () => null,
          a: ({ children, href }) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>,
          table: ({ children }) => <div className="markdown-table"><table>{children}</table></div>,
        }}>
        {children}
      </Markdown>
    </div>
  );
}
