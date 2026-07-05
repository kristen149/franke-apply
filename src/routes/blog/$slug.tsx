import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { generateMeta } from "@/lib/seo";
import { getPostBySlug } from "@/lib/blogData";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Logo } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { useI18n } from "@/lib/i18n";
import { Calendar, Clock, ArrowLeft, Share2, Twitter, Linkedin, Check } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/blog/$slug")({
  component: BlogPost,
  head: ({ params }) => {
    const post = getPostBySlug(params.slug);
    return generateMeta({
      title: post ? `${post.title} – FrankeApply Blog` : "Post not found – FrankeApply",
      description: post?.description ?? "",
      url: `https://frankeapply.com/blog/${params.slug}`,
      image: post?.image ?? "https://frankeapply.com/og-image.png",
    });
  },
});

function BlogPost() {
  const { t } = useI18n();
  const { slug } = useParams({ from: "/blog/$slug" });
  const post = getPostBySlug(slug);
  const [copied, setCopied] = useState(false);

  if (!post) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p className="text-xl text-muted-foreground">Post not found.</p>
        <Button asChild variant="outline">
          <Link to="/blog">← Back to Blog</Link>
        </Button>
      </div>
    );
  }

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20 flex flex-col justify-between">
      <div>
        {/* Navigation Header */}
        <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-2.5 sm:px-4 md:px-8">
            <Link to="/" className="flex items-center gap-1.5">
              <Logo className="h-6 sm:h-7 w-auto" />
            </Link>

            <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
              <a href="/#features" className="text-muted-foreground transition-colors hover:text-foreground">
                {t("landing.nav.features")}
              </a>
              <a href="/#how-it-works" className="text-muted-foreground transition-colors hover:text-foreground">
                {t("landing.nav.howItWorks")}
              </a>
              <a href="/#community" className="text-muted-foreground transition-colors hover:text-foreground">
                {t("landing.nav.community")}
              </a>
              <a href="/#success-stories" className="text-muted-foreground transition-colors hover:text-foreground">
                {t("landing.nav.successStories")}
              </a>
              <Link to="/pricing" className="text-muted-foreground transition-colors hover:text-foreground">
                {t("landing.nav.pricing")}
              </Link>
              <Link to="/blog" className="text-foreground font-semibold transition-colors hover:text-foreground">
                Blog
              </Link>
              <a href="/#faq" className="text-muted-foreground transition-colors hover:text-foreground">
                {t("landing.nav.faq")}
              </a>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-3">
              <LangSwitcher />
              <Link to="/auth">
                <Button
                  size="sm"
                  className="bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm px-2.5 sm:px-3"
                >
                  {t("landing.nav.signin")}
                </Button>
              </Link>
            </div>
          </div>
        </header>

        {/* Article Hero Header */}
        <div className="border-b border-border/60 bg-surface/10 py-12 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />

          <div className="max-w-4xl mx-auto px-4 md:px-8 space-y-6">
            {/* Breadcrumb Navigation */}
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to articles
            </Link>

            <div className="space-y-4">
              <Badge className="bg-primary/10 text-primary border-primary/20 font-semibold px-3 py-1">
                {post.category}
              </Badge>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
                {post.title}
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
                {post.description}
              </p>
            </div>

            {/* Author and Metadata Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-4 border-t border-border/60">
              <div className="flex items-center gap-3">
                <Avatar className="w-11 h-11 border border-border shadow-sm">
                  <AvatarImage src={post.author.avatar} alt={post.author.name} />
                  <AvatarFallback>{post.author.name[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold text-foreground">{post.author.name}</p>
                  <p className="text-xs text-muted-foreground">{post.author.role}</p>
                </div>
              </div>

              <div className="flex items-center gap-6 text-sm text-muted-foreground font-medium">
                <span className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-muted-foreground/80" />
                  {post.date}
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-muted-foreground/80" />
                  {post.readTime}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-16">
          <div className="grid md:grid-cols-4 gap-12">
            {/* Side Toolbar / Sharing */}
            <div className="hidden md:flex flex-col gap-6 sticky top-28 self-start">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/80">
                Share Article
              </p>
              <div className="flex flex-col gap-2.5">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleShare}
                  className="w-10 h-10 rounded-full hover:bg-primary/5 hover:text-primary transition-colors"
                  title="Copy link"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="w-10 h-10 rounded-full hover:bg-sky-500/5 hover:text-sky-500 transition-colors"
                  onClick={() => window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}`)}
                  title="Share on Twitter"
                >
                  <Twitter className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="w-10 h-10 rounded-full hover:bg-blue-700/5 hover:text-blue-700 transition-colors"
                  onClick={() => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`)}
                  title="Share on LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Article Content */}
            <div className="md:col-span-3 space-y-10">
              {/* Header Image */}
              <div className="aspect-[16/9] rounded-2xl overflow-hidden shadow-soft border border-border bg-muted">
                <img
                  src={post.image}
                  alt={post.title}
                  className="object-cover w-full h-full"
                />
              </div>

              {/* Render HTML content with premium inline formatting */}
              <article
                className="prose max-w-none text-foreground/90 leading-relaxed font-normal
                  [&>h2]:text-2xl [&>h2]:font-bold [&>h2]:text-foreground [&>h2]:mt-10 [&>h2]:mb-4 [&>h2]:tracking-tight
                  [&>p]:mb-6 [&>p]:text-muted-foreground [&>p]:leading-relaxed [&>p]:text-[16px] sm:[&>p]:text-[17px]
                  [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:space-y-3 [&>ul]:mb-8 [&>ul]:text-muted-foreground
                  [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:space-y-3 [&>ol]:mb-8 [&>ol]:text-muted-foreground
                  [&>ol>li>strong]:text-foreground [&>ul>li>strong]:text-foreground
                  [&>p>a]:text-primary [&>p>a]:underline hover:[&>p>a]:text-primary-hover [&>p>a]:font-medium"
                dangerouslySetInnerHTML={{ __html: post.content }}
              />

              {/* Mobile share row */}
              <div className="flex md:hidden items-center justify-between border-y border-border py-4 mt-8">
                <span className="text-sm font-semibold text-muted-foreground">Share this article:</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleShare}>
                    {copied ? "Copied" : "Copy Link"}
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => window.open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(window.location.href)}`)}>
                    <Twitter className="w-4 h-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.href)}`)}>
                    <Linkedin className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Post Footer CTA */}
              <div className="bg-surface/30 border border-border/80 rounded-2xl p-8 text-center space-y-4 mt-12">
                <h3 className="text-xl font-bold text-foreground">
                  Ready to stand out in the German job market?
                </h3>
                <p className="text-muted-foreground text-sm max-w-md mx-auto">
                  Optimize your CV, write perfect cover letters, and get matching jobs in 1-Click using our AI platform.
                </p>
                <div className="pt-2 flex justify-center gap-3">
                  <Button asChild>
                    <Link to="/">Start free now</Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link to="/blog">View more guides</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer matching index.tsx */}
      <footer className="border-t bg-background">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground md:flex-row md:px-8">
          <div className="flex items-center gap-3">
            <Logo className="h-5 w-auto" />
            <span>
              © {new Date().getFullYear()} Franke Personal. {t("landing.footer.rights")}
            </span>
          </div>
          <div className="flex flex-wrap gap-6 items-center">
            <a
              href="https://www.linkedin.com/company/frankeapply/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground flex items-center gap-1.5"
            >
              <Linkedin className="h-4 w-4" />
              <span>LinkedIn</span>
            </a>
            <Link to="/community" className="hover:text-foreground">
              {t("landing.nav.community")}
            </Link>
            <Link to="/pricing" className="hover:text-foreground">
              {t("landing.nav.pricing")}
            </Link>
            <Link to="/privacy" className="hover:text-foreground">
              {t("landing.footer.privacy")}
            </Link>
            <Link to="/terms" className="hover:text-foreground">
              {t("landing.footer.terms")}
            </Link>
            <Link to="/impressum" className="hover:text-foreground">
              {t("landing.footer.impressum")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
