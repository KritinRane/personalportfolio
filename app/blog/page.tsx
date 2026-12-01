import type { Metadata } from "next";
import Link from "next/link";
import ListeningShelf from "@/components/ListeningShelf";
import { formatPostDate, getPosts, readingTime } from "@/lib/blog";

export const metadata: Metadata = { title: "Blog" };

export default function Blog() {
  const posts = getPosts();
  return (
    <main className="inner-page blog-page">
      <div className="page-heading"><h1>Blog</h1></div>
      <ListeningShelf />
      {posts.length ? (
        <div className="blog-list">
          {posts.map(post => (
            <article className="blog-entry" key={post.slug}>
              <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              <div>
                <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
                <p>{post.description}</p>
                <div className="blog-entry-meta"><span>{readingTime(post)} min read</span>{post.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
              </div>
            </article>
          ))}
        </div>
      ) : <p className="blog-empty">to be coming soon.</p>}
    </main>
  );
}
