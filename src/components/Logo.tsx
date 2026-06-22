import logo from "@/assets/frankeApply-logo.svg.asset.json";

export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return <img src={logo.url} alt="frankeApply" className={className} />;
}
