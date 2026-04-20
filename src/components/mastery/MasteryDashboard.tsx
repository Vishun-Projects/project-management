"use client";

import React from 'react';
import { cn } from "@/lib/utils";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";

// --- Minimal UI Primitives ---

const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="text-[10px] font-medium uppercase tracking-[0.15em] text-muted-foreground mb-4">
    {children}
  </div>
);

const PrincipleQuote = ({ title, desc }: { title: string; desc: string }) => (
  <div className="border-l-2 border-foreground/80 pl-5 py-0.5 mb-10 max-w-4xl">
    <h3 className="text-[15px] font-medium text-foreground leading-snug">{title}</h3>
    <p className="text-[13px] text-muted-foreground mt-1.5 leading-relaxed">{desc}</p>
  </div>
);

const ConceptGrid = ({ children, cols = 3 }: { children: React.ReactNode; cols?: number }) => (
  <div className={cn(
    "grid gap-4 mb-12",
    cols === 3 ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2"
  )}>
    {children}
  </div>
);

const ConceptCard = ({ label, title, desc }: { label: string; title: string; desc: string }) => (
  <div className="bg-muted/50 p-5 rounded-lg space-y-2">
    <div className="text-[11px] text-muted-foreground font-medium">{label}</div>
    <h4 className="text-[14px] font-medium text-foreground">{title}</h4>
    <p className="text-[12px] text-muted-foreground leading-relaxed font-normal">{desc}</p>
  </div>
);

const ListContainer = ({ children }: { children: React.ReactNode }) => (
  <div className="rounded-xl border border-border overflow-hidden mb-12">
    {children}
  </div>
);

const ListRow = ({ 
  number, 
  title, 
  desc, 
  badge 
}: { 
  number: string; 
  title: string; 
  desc: string;
  badge?: string;
}) => (
  <div className="p-6 border-b border-border last:border-b-0 hover:bg-muted/30 transition-colors flex gap-6 items-start">
    <div className="text-[12px] font-medium text-muted-foreground w-6 shrink-0 pt-0.5">{number}</div>
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <h4 className="text-[14px] font-medium text-foreground">{title}</h4>
        {badge && <Badge variant="secondary" className="text-[9px] px-1.5 py-0 bg-muted text-muted-foreground border-none font-medium">{badge}</Badge>}
      </div>
      <p className="text-[13px] text-muted-foreground leading-relaxed">{desc}</p>
    </div>
  </div>
);

// --- Content Page ---

export function MasteryDashboard() {
  return (
    <div className="bg-background min-h-screen text-foreground antialiased pt-10 pb-32 max-w-6xl mx-auto px-4 lg:px-8">
      {/* Header */}
      <div className="space-y-2 mb-10">
        <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Engineering Library</div>
        <h1 className="text-[20px] font-medium text-foreground tracking-tight">From coder to leader.</h1>
        <p className="text-[13px] text-muted-foreground">Pick a section. Read. Apply.</p>
      </div>

      <Tabs defaultValue="thinking" className="w-full">
        {/* Navigation */}
        <div className="relative mb-12">
          <TabsList className="bg-transparent h-auto p-0 flex space-x-6 justify-start overflow-x-auto no-scrollbar">
            {[
              { id: 'thinking', label: 'Thinking' },
              { id: 'understanding', label: 'Understanding' },
              { id: 'library', label: 'The Library' },
              { id: 'talking', label: 'Talking' },
              { id: 'nitin', label: "Manager's rules" },
              { id: 'doing', label: 'Doing' }
            ].map(tab => (
              <TabsTrigger 
                key={tab.id}
                value={tab.id}
                className="data-[state=active]:bg-foreground data-[state=active]:text-background px-4 py-1.5 rounded-full text-[13px] font-medium transition-all text-muted-foreground hover:text-foreground bg-transparent shadow-none"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <div className="absolute bottom-[-16px] left-0 right-0 h-[1px] bg-border" />
        </div>

        {/* --- Tabs Content Sections (Thinking, Understanding, etc.) --- */}
        {/* Note: Internal components like ConceptCard already use bg-muted/border-border logic or need to be adjusted */}
        
        {/* --- Content Sections remain the same but use semantic primitives --- */}

        {/* --- Thinking Tab --- */}
        <TabsContent value="thinking" className="mt-0 outline-none space-y-12">
          <div className="animate-in fade-in duration-500">
            <SectionLabel>Section 1 — Thinking</SectionLabel>
            <PrincipleQuote 
              title="Treat every project like a business problem first."
              desc="The biggest mistake is jumping into code. Your job is to turn vague intent into a controlled system."
            />
            
            <SectionLabel>Core Concepts</SectionLabel>
            <ConceptGrid>
              <ConceptCard 
                label="The question to ask"
                title="What outcome?"
                desc="Not features. Not screens. The actual business result."
              />
              <ConceptCard 
                label="Coder brain"
                title="I'll build it myself"
                desc="Fast short-term. Bottleneck long-term."
              />
              <ConceptCard 
                label="Leader brain"
                title="How do I help them?"
                desc="Slower start. Better system over time."
              />
            </ConceptGrid>

            <SectionLabel>What a lead actually does</SectionLabel>
            <ListContainer>
              <ListRow 
                number="01"
                title="Clarity"
                desc="Everyone knows what's being built, why, and what done looks like."
              />
              <ListRow 
                number="02"
                title="Unblocking"
                desc="Remove obstacles so the team can move. Not a bottleneck — a barrier-remover."
              />
              <ListRow 
                number="03"
                title="Context"
                desc="Team knows enough to make good decisions without asking you for everything."
              />
              <ListRow 
                number="04"
                title="Accountability"
                desc="Every deliverable has a named owner. Not 'the team.' A person."
              />
            </ListContainer>
          </div>
        </TabsContent>

        <TabsContent value="understanding" className="mt-0 outline-none space-y-12">
          <div className="animate-in fade-in duration-500">
            <SectionLabel>Section 2 — Understanding</SectionLabel>
            <PrincipleQuote 
              title="Discovery is where hidden requirements live."
              desc="Turn vague intent into a controlled system: what, for whom, why, by when, and with what constraints."
            />
            <SectionLabel>The 6 Steps of Discovery</SectionLabel>
            <ConceptGrid cols={3}>
              {[
                { t: 'Discover People', d: 'Identify workers, decision makers, and people who might hate the change.' },
                { t: 'Define Scope', d: 'Agree on what is in and what is explicitly OUT. Stop the slow-motion disaster.' },
                { t: 'Translate', d: 'Move from Business talk → Product talk → Technical architecture.' },
                { t: 'Design First', d: 'Plan the structure: data models, user flows, and edge cases early.' },
                { t: 'Thin Slices', d: 'Plan by user value, not by technical silos like frontend or backend.' },
                { t: 'Control Change', d: 'Managed change vs chaotic change. Track every request and impact.' },
              ].map((step, i) => (
                <ConceptCard key={i} label={`Step 0${i+1}`} title={step.t} desc={step.d} />
              ))}
            </ConceptGrid>
            <SectionLabel>The Unsaid Questions</SectionLabel>
            <ListContainer>
              {[
                ["Who is the REAL decision maker?", "The person who can actually say 'no' at the end."],
                ["What is the definition of done?", "Avoiding the 'almost done' trap at the 90% mark."],
                ["What is the fallback path?", "What happens if a third-party API or feature fails?"],
                ["Who will maintain this?", "Knowing who will handle support and updates after launch."],
                ["What is the biggest risk?", "The thing that could make the project fail even if code is perfect."]
              ].map(([t, d], i) => (
                <ListRow key={i} number={`0${i+1}`} title={t} desc={d} badge="Risk" />
              ))}
            </ListContainer>
          </div>
        </TabsContent>

        <TabsContent value="library" className="mt-0 outline-none space-y-12">
          <div className="animate-in fade-in duration-500">
            <SectionLabel>Section 3 — The Library</SectionLabel>
            <PrincipleQuote 
              title="The documents are the skeleton of project control."
              desc="If it is not written down, it does not exist. Use these templates for every project."
            />
            <ListContainer>
              {[
                { t: "Problem Statement", d: "One paragraph on what is broken and why we are fixing it.", b: "Doc" },
                { t: "Requirements (FR/NFR)", d: "What the system must do and how it must behave (speed, security).", b: "Doc" },
                { t: "Scope Document (SOW)", d: "The deliverables, exclusions, and acceptance criteria.", b: "Doc" },
                { t: "API Contract", d: "Defining endpoints, auth, and payloads before implementation.", b: "Spec" },
                { t: "Technical Design", d: "The architecture, integrations, and failure handling decisions.", b: "Spec" },
                { t: "Acceptance Checklist", d: "The final line between 'done' and 'almost done'.", b: "Check" }
              ].map((doc, i) => (
                <ListRow key={i} number={String(i+1).padStart(2, '0')} title={doc.t} desc={doc.desc} badge={doc.b} />
              ))}
            </ListContainer>
          </div>
        </TabsContent>

        <TabsContent value="talking" className="mt-0 outline-none space-y-12">
          <div className="animate-in fade-in duration-500">
            <SectionLabel>Section 4 — Talking</SectionLabel>
            <PrincipleQuote 
              title="Speak in outcomes, not in technical hurdles."
              desc="Every requirement should answer: who needs it, why they need it, and how you will know it worked."
            />
            <ListContainer>
              {[
                ["Very Important", "Talk in person or on a call immediately. No email threads."],
                ["Daily Updates", "Use the dashboard or group chat for visibility."],
                ["Logic Decisions", "Write them down in a formal document or shared log."],
                ["Giving Estimates", "Don't just say 'soon'. Give a date for when you'll give the answer."],
                ["No Over-Interaction", "Don't disturb until the deadline passes once the estimate is given."]
              ].map(([t, d], i) => (
                <ListRow key={i} number={`0${i+1}`} title={t} desc={d} badge="Rule" />
              ))}
            </ListContainer>
          </div>
        </TabsContent>

        <TabsContent value="nitin" className="mt-0 outline-none space-y-12">
          <div className="animate-in fade-in duration-500">
            <SectionLabel>Section 5 — Manager's Rules</SectionLabel>
            <PrincipleQuote 
              title="Rules for technical and process discipline."
              desc="Hard lessons learned from real-world scaling and team management."
            />
            <SectionLabel>Technical Wisdom</SectionLabel>
            <ConceptGrid cols={2}>
               <ConceptCard label="Database" title="Slow Query? Run fast" desc="If a search is slow, don't just wait. Change the logic or structure for speed." />
               <ConceptCard label="Validation" title="Server Time Only" desc="Never use client-side time for storing or validating data. Use the source of truth." />
               <ConceptCard label="Integrity" title="IDs, never Names" desc="Store relations by IDs. If you need fast names, use a child table or JOINs." />
               <ConceptCard label="Scale" title="Thin Modules" desc="Don't let modules go beyond their boundaries. Keep them focused and decoupled." />
            </ConceptGrid>
            <SectionLabel>Process Logic</SectionLabel>
            <ListContainer>
              {[
                ["Main → UAT → Sub", "Sub-branches merge to UAT first, then to the main production branch."],
                ["Info over Raw Data", "Don't just dump lists of data. Provide actionable information for the user."],
                ["Get it in Writing", "Never assume and build. Get confirmation from the POC in writing first."],
                ["No Unnecessary APIs", "Do not add tables or endpoints that aren't strictly required by objectives."]
              ].map(([t, d], i) => (
                <ListRow key={i} number={`0${i+1}`} title={t} desc={d} badge="Strict" />
              ))}
            </ListContainer>
          </div>
        </TabsContent>

        <TabsContent value="doing" className="mt-0 outline-none space-y-12">
          <div className="animate-in fade-in duration-500">
            <SectionLabel>Section 6 — Practical Execution</SectionLabel>
            <PrincipleQuote 
              title="A working small thing is worth more than a half-finished large thing."
              desc="Screens are just the visible part. The real project is underneath."
            />
            <ListContainer>
               {[
                 "Understand the goal and identify stakeholders.",
                 "Capture the current state and manual workarounds.",
                 "Define scope and explicit exclusions.",
                 "Map workflows and edge cases before code.",
                 "Design the data and permissions model.",
                 "Break work into thin vertical slices.",
                 "Build, test against acceptance criteria, and iterate."
               ].map((step, i) => (
                 <ListRow key={i} number={String(i+1).padStart(2, '0')} title={`Step ${i+1}`} desc={step} />
               ))}
            </ListContainer>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
