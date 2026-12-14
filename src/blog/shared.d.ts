export interface BlogSection { heading: string; body: string }
export interface BlogCTA { heading: string; body: string; whatsappMessage?: string }
export interface BlogPost {
  slug: string; title: string; metaTitle: string; metaDescription: string; excerpt: string;
  image: string; imageWidth?: number; imageHeight?: number;
  date: string; dateISO: string; updatedDate?: string; updatedDateISO?: string;
  readTime: string; author: string; category: string; sections: BlogSection[]; cta?: BlogCTA;
}
export const AUTHOR: string;
export const CATEGORIES: string[];
export const WA_NUMBER: string;
export function esc(s?: string): string;
export function strip(html?: string): string;
export function slugify(s?: string): string;
export function words(post: Pick<BlogPost, "sections">): number;
export function readTime(post: Pick<BlogPost, "sections">): string;
export function mapLink(href: string, known?: Set<string>): string;
export function relink(html: string, known?: Set<string>): string;
export function md(src?: string): string;
export function fmtDate(iso: string): string;
export function articleBody(post: BlogPost, known?: Set<string>): string;
export function toc(post: BlogPost): string;
export function card(post: BlogPost, i?: number, eager?: boolean): string;
