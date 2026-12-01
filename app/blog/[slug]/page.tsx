import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPostDate, getPosts, readingTime } from "@/lib/blog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPosts().find(entry => entry.slug === slug);
  if (!post) return { title: "Post not found" };
  return { title: post.title, description: post.description };
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;
  const post = getPosts().find(entry => entry.slug === slug);
  if (!post) notFound();

  return (
    <main className="inner-page blog-article">
      <Link href="/blog" className="text-link">← all notes</Link>
      <article>
        <header className="page-heading">
          <p className="eyebrow"><time dateTime={post.date}>{formatPostDate(post.date)}</time> / {readingTime(post)} MIN READ</p>
          <h1>{post.title}</h1>
          <p>{post.description}</p>
          <div className="tags">{post.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
        </header>
        <div className="blog-prose">
          {post.sections.map((section, index) => (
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
