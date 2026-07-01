import { marked } from "marked";

export interface Post {
  slug: string;
  title: string;
  description: string;
  date: string;
  image: string;
  content: string; // HTML format
  category: string;
  readTime: string;
  author: {
    name: string;
    avatar: string;
    role: string;
  };
}

// Simple custom front-matter parser to avoid node/browser compatibility issues
function parseFrontMatter(fileContent: string) {
  const match = fileContent.match(/^---\r?\n([\s\S]+?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { data: {} as Record<string, string>, content: fileContent };
  }

  const yamlSection = match[1];
  const content = match[2];
  const data: Record<string, string> = {};

  yamlSection.split(/\r?\n/).forEach((line) => {
    const partMatch = line.match(/^([^:]+):\s*(.*)$/);
    if (partMatch) {
      let value = partMatch[2].trim();
      // Remove surrounding quotes
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      } else if (value.startsWith("'") && value.endsWith("'")) {
        value = value.slice(1, -1);
      }
      data[partMatch[1].trim()] = value;
    }
  });

  return { data, content };
}

// Load all markdown files at build time using Vite's glob import
const modules = import.meta.glob("../content/blog/*.md", { query: "?raw", eager: true }) as Record<string, { default: string } | string>;

export const posts: Post[] = Object.entries(modules).map(([path, mod]) => {
  const slug = path.split("/").pop()!.split("?")[0].replace(/\.md$/, "");
  
  // Under Vite glob eager raw loading, the loaded module content can be either mod or mod.default
  const fileContent = typeof mod === "string" ? mod : (mod as any).default || "";
  
  const { data, content } = parseFrontMatter(fileContent);

  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? "",
    date: data.date ?? "",
    image: data.image ?? "https://frankeapply.com/og-image.png",
    category: data.category ?? "General",
    readTime: data.readTime ?? "3 min read",
    author: {
      name: data.authorName ?? "Staff Writer",
      avatar: data.authorAvatar ?? "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&h=100&q=80",
      role: data.authorRole ?? "Editor",
    },
    // Convert markdown content to HTML for direct rendering
    content: marked(content) as string,
  };
});

export function getAllPosts(): Post[] {
  return posts;
}

export function getPostBySlug(slug: string): Post | null {
  return posts.find((p) => p.slug === slug) ?? null;
}
