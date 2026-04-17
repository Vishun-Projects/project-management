"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Calculator,
  Calendar,
  CreditCard,
  Settings,
  Smile,
  User,
  Search,
  Briefcase,
  CheckCircle2,
  Bug,
  Loader2,
  
  Rocket
} from "lucide-react";

import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { globalSearch } from "@/app/actions";
import { useDebounce } from "@/hooks/use-debounce";

export function SearchPalette({ open, setOpen }: { open: boolean, setOpen: (open: boolean) => void }) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(false);
  const debouncedQuery = useDebounce(query, 300);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [setOpen]);

  React.useEffect(() => {
    async function performSearch() {
      if (debouncedQuery.length < 2) {
        setResults(null);
        return;
      }
      setLoading(true);
      try {
        const data = await globalSearch(debouncedQuery);
        setResults(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    performSearch();
  }, [debouncedQuery]);

  const runCommand = React.useCallback(
    (command: () => void) => {
      setOpen(false);
      command();
    },
    [setOpen]
  );

  return (
    <CommandDialog open={open} onOpenChange={setOpen} shouldFilter={false}>
      <DialogTitle className="sr-only">Global Search</DialogTitle>
      <DialogDescription className="sr-only">
        Search for tasks, projects, users, and defects across the entire workspace.
      </DialogDescription>
      <CommandInput 
        placeholder="Search tasks, projects, people..." 
        value={query}
        onValueChange={setQuery}
      />
      <CommandList className="max-h-[450px]">
        {loading && (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-4 w-4 animate-spin text-zinc-500" />
            <span className="ml-2 text-xs text-zinc-500 font-medium">Searching...</span>
          </div>
        )}
        
        {!loading && query.length >= 2 && results && 
         Object.values(results).every((arr: any) => !arr || arr.length === 0) && (
          <div className="py-6 text-center text-sm text-zinc-500">No results found for "{query}".</div>
        )}
        
        {results?.sprints?.length > 0 && (
          <CommandGroup heading="Sprints">
            {results.sprints.map((sprint: any) => (
              <CommandItem
                key={sprint.id}
                onSelect={() => runCommand(() => router.push("/sprints"))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="h-4 w-4 text-amber-500" />
                <span>{sprint.name}</span>
                <span className="ml-auto text-[10px] text-zinc-400 uppercase font-bold">{sprint.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.releases?.length > 0 && (
          <CommandGroup heading="Releases">
            {results.releases.map((release: any) => (
              <CommandItem
                key={release.id}
                onSelect={() => runCommand(() => router.push("/releases"))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Calendar className="h-4 w-4 text-primary" />
                <span>{release.version}</span>
                <span className="ml-auto text-[10px] text-zinc-400 uppercase font-bold">{release.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.tasks?.length > 0 && (
          <CommandGroup heading="Tasks">
            {results.tasks.map((task: any) => (
              <CommandItem
                key={task.id}
                onSelect={() => runCommand(() => router.push(`/tasks/${task.id}`))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 text-zinc-500" />
                <span>{task.title}</span>
                <span className="ml-auto text-[10px] text-zinc-400 uppercase font-bold">{task.status}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.projects?.length > 0 && (
          <CommandGroup heading="Projects">
            {results.projects.map((project: any) => (
              <CommandItem
                key={project.id}
                onSelect={() => runCommand(() => router.push(`/projects/${project.shortId?.toLowerCase()}`))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Briefcase className="h-4 w-4 text-zinc-500" />
                <span>{project.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.defects?.length > 0 && (
          <CommandGroup heading="Defects">
            {results.defects.map((defect: any) => (
              <CommandItem
                key={defect.id}
                onSelect={() => runCommand(() => router.push(`/defects/${defect.id}`))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Bug className="h-4 w-4 text-rose-500" />
                <span>{defect.title}</span>
                <span className="ml-auto text-[10px] text-rose-500 uppercase font-bold">{defect.severity}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results?.users?.length > 0 && (
          <CommandGroup heading="People">
            {results.users.map((user: any) => (
              <CommandItem
                key={user.id}
                onSelect={() => runCommand(() => router.push(`/team?user=${user.email}`))}
                className="flex items-center gap-2 cursor-pointer"
              >
                <User className="h-4 w-4 text-zinc-500" />
                <span>{user.name}</span>
                <span className="ml-auto text-[10px] text-zinc-400">{user.email}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandSeparator />
        
        <CommandGroup heading="Settings">
          <CommandItem onSelect={() => runCommand(() => router.push("/settings"))} className="cursor-pointer">
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
            <CommandShortcut>⌘S</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
