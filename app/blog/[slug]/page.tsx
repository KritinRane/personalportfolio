import { getPublishedPost } from "@/lib/notion-blog";
import BlogMarkdown from "@/components/BlogMarkdown";
import type { Metadata } from "next";
import Link from "next/link";
import BlogViews from "@/components/BlogViews";
import { notFound } from "next/navigation";
import { formatPostDate, readingTime } from "@/lib/blog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Post not found" };
  return { title: post.title, description: post.description };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  return (
    <main className="inner-page blog-article">
      <Link href="/blog" className="text-link">← all posts</Link>
      <article>
        <header className="page-heading">
          <p className="eyebrow"><time dateTime={post.date}>{formatPostDate(post.date)}</time> / {readingTime(post)} MIN READ / <BlogViews slug={post.slug} record /></p>
          <h1>{post.title}</h1>
          <div className="tags">{post.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
        </header>
        <div className="blog-prose">
          {post.markdown !== undefined ? <BlogMarkdown content={post.markdown} /> : post.sections.map((section, index) => (
            <section key={index}>
              {section.heading && <h2>{section.heading}</h2>}
              {section.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
            </section>
          ))}
        </div>
      </article>
      <div className="blog-article-end"><span>thanks for reading.</span><Link href="/guestbook" className="text-link">leave a thought ↗</Link></div>
    </main>
  );
}
