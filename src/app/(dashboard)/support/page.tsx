import { 
  LifeBuoy, 
  MessageCircle, 
  FileText, 
  PhoneCall,
  Search,
  ChevronRight
} from "lucide-react";

const faqItems = [
  {
    q: "How do I reset my PrecisionERP password?",
    a: "Contact your local system administrator or click 'Forgot Password' on the login node. Ensure you have your hardware token ready for 2FA."
  },
  {
    q: "Why is my Node Telemetry not syncing?",
    a: "Verify that port 4430 is open on your local firewall and that the firmware hash matches the current deployment Phase."
  },
  {
    q: "Can I export reports to CSV?",
    a: "Yes, use the 'Export Manifest' button located at the top right of the Management Reports view."
  }
];

export default function SupportPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Hero Section */}
      <div className="bg-zinc-900 dark:bg-white rounded-lg p-10 text-center space-y-6">
        <h2 className="text-3xl font-bold tracking-tight text-primary-foreground">
          How can we help?
        </h2>
        <div className="max-w-xl mx-auto relative group">
          <Search className="absolute left-4 top-1/2 -tranzinc-y-1/2 w-5 h-5 text-zinc-400 group-focus-within:text-zinc-900 transition-colors" />
          <input 
            type="text" 
            placeholder="Search documentation, API references, or FAQs..." 
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-zinc-100 border-none rounded-md text-sm focus:ring-2 focus:ring-zinc-400 outline-none text-zinc-900 "
          />
        </div>
      </div>

      {/* Support Channels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SupportCard 
          icon={FileText} 
          title="Documentation" 
          desc="Browse our comprehensive guides and API references." 
          action="Read Docs"
        />
        <SupportCard 
          icon={MessageCircle} 
          title="Community Forum" 
          desc="Connect with other architects and engineers." 
          action="Join Discussion"
        />
        <SupportCard 
          icon={PhoneCall} 
          title="Priority Support" 
          desc="Direct line to our Tier 3 infrastructure engineers." 
          action="Open Ticket"
        />
      </div>

      {/* FAQ Section */}
      <div className="pt-8">
        <h3 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white mb-6">
          Frequently Asked Questions
        </h3>
        <div className="space-y-4">
          {faqItems.map((item, i) => (
            <div key={i} className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-6 ">
              <h4 className="text-base font-semibold text-zinc-900 dark:text-white mb-2">{item.q}</h4>
              <p className="text-sm text-zinc-500 leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SupportCard({ icon: Icon, title, desc, action }: any) {
  return (
    <div className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-md p-6  hover:border-zinc-400 dark:hover:border-zinc-600 transition-colors cursor-pointer group flex flex-col justify-between">
      <div>
        <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center mb-4">
          <Icon className="w-5 h-5 text-zinc-900 dark:text-white" />
        </div>
        <h3 className="text-sm font-semibold text-zinc-900 dark:text-white mb-2">{title}</h3>
        <p className="text-xs text-zinc-500 leading-relaxed">{desc}</p>
      </div>
      <div className="mt-6 flex items-center text-xs font-semibold text-zinc-900 dark:text-white group-hover:underline">
        {action}
        <ChevronRight className="w-3.5 h-3.5 ml-1" />
      </div>
    </div>
  );
}
