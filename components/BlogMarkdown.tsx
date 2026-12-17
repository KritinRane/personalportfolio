import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

// React Markdown escapes raw HTML and filters unsafe URL protocols. No executable
// HTML/MDX from Notion is evaluated. The existing blog-prose theme handles layout.
export default function BlogMarkdown({ content }: { content: string }) {
  return <Markdown remarkPlugins={[remarkGfm]}>{content}</Markdown>;
}
