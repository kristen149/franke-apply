import logo from "@/assets/frankeApply.svg.asset.json";

export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return <img src={logo.url} alt="frankeApply" className={className} />;
}
