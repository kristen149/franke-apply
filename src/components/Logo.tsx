import logo from "@/assets/frankeApply.svg";

export function Logo({ className = "h-8 w-auto" }: { className?: string }) {
  return <img src={logo} alt="frankeApply application tracker logo" className={className} />;
}

