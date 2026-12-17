export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  sections: { heading?: string; paragraphs: string[] }[];
  markdown?: string;
  notionPageId?: string;
};

// Add finished posts here. Dates use YYYY-MM-DD; slugs use lowercase-with-hyphens.
export const blogPosts: BlogPost[] = [
  {
    "slug": "blog-1",
    "title": "Blog 1",
    "description": "A little bit about myself and how I found the part of Computer Science that interested me.",
    "date": "2026-12-16",
    "tags": [],
    "sections": [
      {
        "paragraphs": [
          "With this being the first of many professional/personal blog posts, I hope it’s entertaining enough to keep reading this one to completion, and hopefully the future ones to come.",
          "I wanted my first post to be a little bit about myself. My name is Kritin, and I'm a junior at Stevens Institute of Technology studying Computer Science.",
          "A little on why I chose Computer Science. There were definitely many times when I questioned why I was a Computer Science major.",
          "To be very honest, during the COVID era and that awkward period between quarantine and starting freshman year of college, I kept seeing Frank Niu's and Sajjaad Khader videos about how Computer Science will be the highest-paying job market to enter. All you had to do was complete four years of your bachelor's degree, and supposedly you'd be making the same salary as surgeons and quants, except you'd only have to spend four years in school.",
          "In my freshman-year head, that sounded like the perfect answer for me, especially because I'd always had a fascination with computers ever since I was little.",
          "But to be completely frank, going into senior year of high school, I had absolutely no idea what I wanted to study. I was always pretty average at everything, and I never really knew what I wanted to be.",
          "My mom always said that my nurturing qualities could lead me toward medicine, but to be honest, I didn't want to spend 20 years in college (no offense to the current medicine students).",
          "I also thought about engineering, but high school physics (shoutout Mr.D’Amelio, great teacher, horrible content) had traumatized me enough to the point that it steered me away from engineering as a whole.",
          "And then came Computer Science.",
          "Four years of learning how to talk to computers, in different languages, in different patterns, and how to stop them from talking too much.",
          "I finally felt like this was my calling.",
          "But I'd be lying to myself if I didn't admit that, initially, it felt like I was just trying to convince myself that Computer Science was for me.",
          "Frankly, throughout freshman and sophomore year, I constantly questioned why I was in this major. I didn't really enjoy a lot of the introductory material we were being taught (CS 115, CS 135, shoutout to Professor Zumrut for being an amazing professor).",
          "Day by day, as I completed my coursework (pre-AI lol), I consistently found myself asking the same question: Why did I ever choose this major?",
          "There were so many times during these years where I'd research other fields I could potentially enter. Some were somewhat aligned with CS. Others that were completely different, like medicine, mathematics, or even quant.",
          "As you can probably tell by now, I never initially felt like Computer Science was my calling.",
          "But I'm very grateful that I stuck with it for as long as I did, because in the end, the fruit was a lot more valuable than I had expected.",
          "I was fortunate enough to be selected to join the Stevens Student Managed Investment Fund, where I got to experience a completely different side of Computer Science.",
          "It wasn't just about input and output anymore, but about infrastructure and understanding how systems operate when dealing with millions of data points.",
          "I've learned more through this experience than I did in many of my introductory CS courses, which, looking back, makes sense. I got the opportunity to learn about Kubernetes, Docker, and how to manage systems at scale.",
          "I finally felt like this was my calling.",
          "I was working alongside a team of developers who were far smarter than me and, quite frankly, mogged my shi.",
          "Tasks they could finish in seconds took me weeks to complete.",
          "But for the first time, I was finally enjoying learning the material.",
          "It was that initial feeling of excitement that reassured me I hadn't made the wrong choice.",
          "Around this time, I also got the chance to take more advanced courses that I found genuinely interesting, like Human-Computer Interaction, Web Development, Theory of Computation, and Systems Programming.",
          "I finally started to enjoy my time at Stevens as a CS major.",
          "I'm also part of the Stevens Software Engineering Club as the Head of Engineering, although this role has been more focused on leadership than technical work. Shoutout to my e-board at SEC.",
          "But as I reflect and write this post, I'm realizing that sometimes it's worth seeing things through, even when you're not entirely sure where they're going to lead.",
          "I spent a lot of time questioning whether I had made the right decision, when in reality, I just hadn't discovered the part of Computer Science that actually interested me yet.",
          "And I think that's something worth remembering. Just because you don't enjoy something at first doesn't necessarily mean it's not for you. Sometimes you just haven't found the right part of it.",
          "As I conclude the first blog post on my personal website, I hope you made it to the end, enjoyed reading it, and look forward to the future ones.",
          "If you're a recruiter reading this, I always wanted to do CS from the start, and I've loved it through and through 🙏🏻."
        ]
      }
    ]
  }
];

export function getPosts() {
  return [...blogPosts].sort((a, b) => b.date.localeCompare(a.date));
}

export function readingTime(post: BlogPost) {
  const words = (post.markdown ?? post.sections.flatMap(section => section.paragraphs).join(" ")).trim().split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function formatPostDate(date: string) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}
