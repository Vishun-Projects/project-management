import { getUser } from "@/app/actions";
import { redirect } from "next/navigation";
import { MobileCard, MobileBadge } from "@/components/mobile/MobileCard";
import { GraduationCap, BookOpen, Clock, Bookmark, ChevronRight } from "lucide-react";

export const dynamic = 'force-dynamic';

const concepts = [
  { title: "System Design Fundamentals", category: "Architecture", readTime: 12, bookmarked: true },
  { title: "Tech Lead Communication", category: "Leadership", readTime: 8, bookmarked: false },
  { title: "Agile & Scrum Deep Dive", category: "Methodology", readTime: 15, bookmarked: true },
  { title: "Solution Architecture Patterns", category: "Architecture", readTime: 20, bookmarked: false },
  { title: "Code Review Best Practices", category: "Engineering", readTime: 6, bookmarked: false },
  { title: "Managing Technical Debt", category: "Engineering", readTime: 10, bookmarked: true },
];

const quotes = [
  "A good system shortens the road to the goal. — Ralph Waldo Emerson",
  "Simplicity is the soul of efficiency. — Austin Freeman",
  "Make it work, make it right, make it fast. — Kent Beck",
];

export default async function MobileMasteryPage() {
  const user = await getUser();
  const isSuperuser = user?.email === 'vishunvishwakarma90211@gmail.com' || user?.profile?.role?.name === 'Superuser';

  if (!user || !isSuperuser) {
    redirect("/");
  }

  const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

  return (
    <div className="space-y-6 pb-24">
      <div className="flex justify-between items-end mb-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">Engineering Library</h2>
          <p className="text-xs text-zinc-500 mt-1">Mastery & leadership concepts</p>
        </div>
        <GraduationCap className="h-5 w-5 text-zinc-400" />
      </div>

      {/* Hero Quote */}
      <div className="bg-zinc-900 dark:bg-zinc-800 rounded-2xl p-5 border border-zinc-800">
        <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest mb-3">Today's Insight</p>
        <p className="text-base font-bold text-white leading-relaxed italic">"{randomQuote}"</p>
      </div>

      {/* Bookmarked */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Bookmarked</h3>
        <div className="space-y-3">
          {concepts.filter(c => c.bookmarked).map((concept) => (
            <MobileCard key={concept.title} className="flex items-center gap-3 group">
              <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/30 flex items-center justify-center shrink-0">
                <Bookmark className="h-4 w-4 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">{concept.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <MobileBadge variant="info">{concept.category}</MobileBadge>
                  <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" />{concept.readTime}m
                  </span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-300 shrink-0" />
            </MobileCard>
          ))}
        </div>
      </section>

      {/* All Concepts */}
      <section>
        <h3 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">All Concepts</h3>
        <div className="space-y-3">
          {concepts.map((concept) => (
            <MobileCard key={concept.title} className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center shrink-0">
                <BookOpen className="h-4 w-4 text-zinc-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">{concept.title}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] font-bold text-zinc-400 uppercase">{concept.category}</span>
                  <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5" />{concept.readTime} min read
                  </span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-zinc-300 shrink-0" />
            </MobileCard>
          ))}
        </div>
      </section>
    </div>
  );
}
