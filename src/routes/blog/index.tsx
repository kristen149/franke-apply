import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { generateMeta } from "@/lib/seo";
import { getAllPosts, Post } from "@/lib/blogData";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Logo } from "@/components/Logo";
import { LangSwitcher } from "@/components/LangSwitcher";
import { useI18n } from "@/lib/i18n";
import { Search, Calendar, Clock, ArrowRight, Mail, Sparkles, BookOpen, Linkedin } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/blog/")({
  component: BlogIndex,
  head: () =>
    generateMeta({
      title: "FrankeApply Blog – Career Tips & AI Insights",
      description:
        "Expert insights, career strategies, and AI analysis tricks to land your dream job in Germany.",
      url: "https://frankeapply.com/blog",
      image: "https://frankeapply.com/og-image.png",
    }),
});

function BlogIndex() {
  const { t } = useI18n();
  const allPosts = getAllPosts();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  // Extract unique categories
  const categories = ["All", ...Array.from(new Set(allPosts.map((p) => p.category)))];

  // Filter and sort posts
  const filteredPosts = allPosts.filter((post) => {
    const matchesCategory =
      selectedCategory === "All" || post.category === selectedCategory;
    const matchesSearch =
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const sortedPosts = [...filteredPosts].sort((a, b) => {
    if (a.slug === "germany-job-market-reality") return -1;
    if (b.slug === "germany-job-market-reality") return 1;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const featuredPost = sortedPosts[0];
  const remainingPosts = sortedPosts.slice(1);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email address");
      return;
    }
    setSubscribed(true);
    toast.success("Subscribed successfully! Welcome to the newsletter.");
    setEmail("");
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

        {/* Hero Section */}
        <div className="relative overflow-hidden pt-16 pb-20 border-b border-border/60 bg-gradient-to-b from-background via-surface/10 to-surface/30">
          {/* Background glow accents matching landing page */}
          <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
          <div className="pointer-events-none absolute top-1/3 right-10 h-80 w-80 rounded-full bg-amber-500/5 blur-[100px]" />

          <div className="max-w-4xl mx-auto px-4 text-center space-y-6">
            <Badge className="bg-primary/10 text-primary border-primary/20 text-xs px-3 py-1 uppercase tracking-wider font-semibold">
              <Sparkles className="w-3.5 h-3.5 mr-1 inline-block" />
              Insights & Guides
            </Badge>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground">
              The <span className="bg-gradient-to-r from-primary to-amber bg-clip-text text-transparent">frankeApply</span> Blog
            </h1>
            <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto font-normal leading-relaxed">
              Expert insights, career strategies, and AI application tricks to accelerate your job search in Germany.
            </p>

            {/* Search and Categories controls */}
            <div className="max-w-2xl mx-auto pt-8 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search articles, tips, guides..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 bg-background border-border shadow-sm focus-visible:ring-primary"
                />
              </div>
              {/* Category selector */}
              <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none justify-start sm:justify-center">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all duration-200 border ${
                      selectedCategory === category
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-background text-muted-foreground border-border hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="max-w-7xl mx-auto py-16 px-4 md:px-8 space-y-16">
          {/* Empty State */}
          {filteredPosts.length === 0 && (
            <div className="text-center py-20 bg-background/50 border rounded-2xl p-8 max-w-md mx-auto space-y-4">
              <BookOpen className="w-12 h-12 text-muted-foreground/60 mx-auto" />
              <h3 className="text-lg font-semibold">No articles found</h3>
              <p className="text-muted-foreground text-sm">
                We couldn't find any articles matching "{searchQuery}" in "{selectedCategory}".
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedCategory("All");
                }}
              >
                Reset filters
              </Button>
            </div>
          )}

          {/* Featured Post Card */}
          {featuredPost && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-foreground/80 tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                Featured Post
              </h2>
              <Link
                to="/blog/$slug"
                params={{ slug: featuredPost.slug }}
                className="group block"
              >
                <Card className="overflow-hidden border-border bg-background shadow-soft hover:shadow-card transition-all duration-300 rounded-2xl">
                  <div className="grid md:grid-cols-2 gap-0">
                    <div className="relative aspect-[16/10] md:aspect-auto overflow-hidden bg-muted">
                      <img
                        src={featuredPost.image}
                        alt={featuredPost.title}
                        className="object-cover w-full h-full group-hover:scale-102 transition-transform duration-500 ease-out"
                      />
                      <div className="absolute top-4 left-4">
                        <Badge className="bg-primary/90 text-primary-foreground backdrop-blur-sm border-none font-semibold px-3 py-1">
                          {featuredPost.category}
                        </Badge>
                      </div>
                    </div>
                    <div className="p-8 md:p-12 flex flex-col justify-between space-y-6 bg-gradient-to-br from-background to-surface/10">
                      <div className="space-y-4">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground font-medium">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {featuredPost.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {featuredPost.readTime}
                          </span>
                        </div>
                        <h3 className="text-2xl sm:text-3xl font-bold group-hover:text-primary transition-colors leading-tight">
                          {featuredPost.title}
                        </h3>
                        <p className="text-muted-foreground leading-relaxed">
                          {featuredPost.description}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-6 border-t border-border">
                        <div className="flex items-center gap-3">
                          <Avatar className="w-10 h-10 border border-border shadow-sm">
                            <AvatarImage src={featuredPost.author.avatar} alt={featuredPost.author.name} />
                            <AvatarFallback>{featuredPost.author.name[0]}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-semibold text-foreground">{featuredPost.author.name}</p>
                            <p className="text-xs text-muted-foreground">{featuredPost.author.role}</p>
                          </div>
                        </div>
                        <span className="flex items-center gap-1 text-sm font-semibold text-primary group-hover:gap-2 transition-all">
                          Read post
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            </div>
          )}

          {/* Remaining Posts Grid */}
          {remainingPosts.length > 0 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-foreground/80 tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-border" />
                Latest Articles
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-2 gap-8">
                {remainingPosts.map((post) => (
                  <Link
                    key={post.slug}
                    to="/blog/$slug"
                    params={{ slug: post.slug }}
                    className="group block h-full"
                  >
                    <Card className="h-full flex flex-col overflow-hidden border-border bg-background shadow-soft hover:shadow-card hover:-translate-y-1 transition-all duration-300 rounded-xl">
                      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                        <img
                          src={post.image}
                          alt={post.title}
                          className="object-cover w-full h-full group-hover:scale-103 transition-transform duration-500 ease-out"
                        />
                        <div className="absolute top-3 left-3">
                          <Badge className="bg-primary/95 text-primary-foreground font-semibold px-2.5 py-0.5 text-xs">
                            {post.category}
                          </Badge>
                        </div>
                      </div>
                      <CardContent className="p-6 flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-3">
                          <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {post.date}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {post.readTime}
                            </span>
                          </div>
                          <h3 className="text-xl font-bold group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                            {post.title}
                          </h3>
                          <p className="text-muted-foreground text-sm line-clamp-3 leading-relaxed">
                            {post.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-4 border-t border-border mt-auto">
                          <div className="flex items-center gap-2.5">
                            <Avatar className="w-8 h-8 border border-border shadow-sm">
                              <AvatarImage src={post.author.avatar} alt={post.author.name} />
                              <AvatarFallback>{post.author.name[0]}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-xs font-semibold text-foreground">{post.author.name}</p>
                            </div>
                          </div>
                          <span className="flex items-center gap-1 text-xs font-semibold text-primary group-hover:gap-1.5 transition-all">
                            Read →
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Premium Newsletter Box */}
          <div className="bg-gradient-to-br from-primary via-primary-hover to-amber rounded-2xl p-8 md:p-12 shadow-xl text-primary-foreground relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none -z-0" />
            <div className="relative z-10 max-w-3xl mx-auto grid md:grid-cols-5 gap-8 items-center">
              <div className="md:col-span-3 space-y-3 text-left">
                <Badge className="bg-white/20 text-white border-none font-semibold px-2.5 py-0.5 text-xs">
                  Stay updated
                </Badge>
                <h3 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Get job strategies delivered to your inbox
                </h3>
                <p className="text-white/80 leading-relaxed text-sm sm:text-base">
                  Join our newsletter to receive the latest German job market analysis, AI application updates, and exclusive discount codes directly.
                </p>
              </div>
              <div className="md:col-span-2 w-full">
                {subscribed ? (
                  <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-6 text-center space-y-2">
                    <Mail className="w-8 h-8 mx-auto" />
                    <p className="font-semibold text-base">Check your inbox!</p>
                    <p className="text-xs text-white/80">We've sent a welcome email to confirm your subscription.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubscribe} className="flex flex-col gap-2.5">
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-white/10 border-white/25 placeholder:text-white/60 text-white focus-visible:ring-white h-11"
                    />
                    <Button type="submit" className="bg-white text-primary hover:bg-white/95 font-semibold h-11 transition-all">
                      Subscribe Newsletter
                    </Button>
                  </form>
                )}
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
