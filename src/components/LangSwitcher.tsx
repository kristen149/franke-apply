import { Globe } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

export function LangSwitcher() {
  const { lang, setLang } = useI18n();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1 rounded-full px-2 sm:px-3">
          <Globe className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">{lang === "EN" ? "English" : "Deutsch"}</span>
          <span className="sm:hidden">{lang}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => setLang("EN")}>🇬🇧 English</DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLang("DE")}>🇩🇪 Deutsch</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
