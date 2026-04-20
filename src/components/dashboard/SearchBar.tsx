import { useState } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface SearchBarProps {
  onSearch: (email: string) => void;
  isLoading: boolean;
}

const SearchBar = ({ onSearch, isLoading }: SearchBarProps) => {
  const [email, setEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) onSearch(email.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-center gap-2 w-full max-w-2xl px-1">
      <div className="relative w-full sm:flex-1">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
        <Input
          type="text"
          placeholder="Search by name or email..."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="pl-11 h-10 bg-[#f7f7f5] dark:bg-muted/30 border-none text-[13px] font-medium placeholder:text-muted-foreground/40 rounded-full"
        />
      </div>
      <Button 
        type="submit" 
        disabled={isLoading || !email.trim()} 
        className="h-10 px-6 w-full sm:w-auto font-medium text-[13px] rounded-full bg-zinc-900 dark:bg-zinc-100 text-background dark:text-foreground hover:opacity-90 transition-opacity"
      >
        {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Fetch Hub"}
      </Button>
    </form>
  );
};

export default SearchBar;
