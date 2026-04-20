import React, { useState, useEffect, useRef } from "react";
import { Search, X, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Props {
  onSearch: (email: string) => void;
  isLoading: boolean;
}

const MobileSearchOverlay = ({ onSearch, isLoading }: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      onSearch(email.trim());
      setIsOpen(false);
    }
  };

  return (
    <>
      {/* Floating Action Button for Search */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-20 right-6 z-40 lg:hidden h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center transition-transform active:scale-95 hover:scale-105 border-4 border-background"
      >
        <Search className="h-6 w-6" />
      </button>

      {/* Full-screen Overlay */}
      <div 
        className={cn(
          "fixed inset-0 z-[60] bg-background/98 lg:hidden transition-all duration-300 ease-in-out",
          isOpen ? "opacity-100 pointer-events-auto translate-y-0" : "opacity-0 pointer-events-none translate-y-10"
        )}
      >
        <div className="flex flex-col h-full">
          <header className="flex items-center gap-4 p-4 border-b border-border">
            <button onClick={() => setIsOpen(false)} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
              <ArrowLeft className="h-6 w-6" />
            </button>
            <h2 className="text-lg font-bold">Search User</h2>
          </header>

          <main className="p-6 space-y-8 flex-1">
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Search for an organization member to view their profile and activity.
              </p>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    ref={inputRef}
                    type="email"
                    placeholder="user@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-14 text-lg bg-muted/40 border-none ring-offset-background placeholder:text-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-primary"
                  />
                </div>
                <Button 
                  type="submit" 
                  disabled={isLoading || !email.trim()} 
                  className="w-full h-14 text-md font-bold uppercase tracking-widest bg-primary hover:bg-primary/90"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-3" />
                      Loading...
                    </>
                  ) : (
                    <>
                      <Search className="h-5 w-5 mr-3" />
                      Search
                    </>
                  )}
                </Button>
              </form>
            </div>

            <div className="space-y-4 pt-4">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground opacity-50">Recent</h3>
              <div className="flex flex-wrap gap-2">
                 {/* Example placeholders for recent searches */}
                 <button onClick={() => setEmail("admin@jajaa.com")} className="px-3 py-1.5 rounded-full bg-muted/50 text-[11px] font-bold border border-border/50 hover:bg-muted transition-colors">
                   admin@jajaa.com
                 </button>
                 <button onClick={() => setEmail("sanket@jajaa.com")} className="px-3 py-1.5 rounded-full bg-muted/50 text-[11px] font-bold border border-border/50 hover:bg-muted transition-colors">
                   sanket@jajaa.com
                 </button>
              </div>
            </div>
          </main>
          
          <footer className="p-6 border-t border-border bg-muted/20">
             <div className="flex items-center gap-3 text-muted-foreground">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Secure Graph Connection Active</span>
             </div>
          </footer>
        </div>
      </div>
    </>
  );
};

export default MobileSearchOverlay;
