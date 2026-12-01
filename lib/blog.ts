export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  sections: { heading?: string; paragraphs: string[] }[];
};

// Add finished posts here. Dates use YYYY-MM-DD; slugs use lowercase-with-hyphens.
// An empty collection displays the blog's intentional unpublished state.
export const blogPosts: BlogPost[] = [];

export function getPosts() {
  return [...blogPosts].sort((a, b) => b.date.localeCompare(a.date));
}

export function readingTime(post: BlogPost) {
  const words = post.sections.flatMap(section => section.paragraphs).join(" ").trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatPostDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}
