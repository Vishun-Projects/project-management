import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Send, 
  Mail, 
  User, 
  AlertCircle, 
  CheckCircle2, 
  History, 
  Layers, 
  ShieldCheck,
  RefreshCw,
  XCircle
} from "lucide-react";
import { sendGraphMail } from "@/services/microsoft-graph";
import { toast } from "sonner";
import { GraphUser } from "@/types/user";

interface Props {
  directoryUsers: GraphUser[];
  currentUserEmail?: string;
}

interface LogEntry {
  id: number;
  time: string;
  status: "success" | "error";
  message: string;
}

const SendMailTab = ({ directoryUsers, currentUserEmail }: Props) => {
  const [targetUser, setTargetUser] = useState<string>(currentUserEmail || "");
  const [fromUser, setFromUser] = useState<string>(currentUserEmail || "");
  const [subject, setSubject] = useState("Latency Test Connection");
  const [message, setMessage] = useState("This is a test email to verify delivery performance via Microsoft Graph API.");
  const [count, setCount] = useState(1);
  const [isSending, setIsSending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState({ success: 0, failure: 0 });

  const addLog = (status: "success" | "error", msg: string) => {
    setLogs(prev => [{
      id: Date.now(),
      time: new Date().toLocaleTimeString(),
      status,
      message: msg
    }, ...prev]);
  };

  const handleBatchSend = async () => {
    if (!fromUser || !targetUser || !subject || !message) {
      toast.error("Please fill in all required fields");
      return;
    }

    if (count > 50) {
      toast.error("Maximum 50 emails allowed per batch");
      return;
    }

    setIsSending(true);
    setProgress(0);
    setLogs([]);
    setStats({ success: 0, failure: 0 });

    let currentSuccess = 0;
    let currentFailure = 0;

    for (let i = 1; i <= count; i++) {
        try {
            await sendGraphMail(fromUser, targetUser, subject, message);
            currentSuccess++;
            addLog("success", `Email ${i}/${count} sent successfully to ${targetUser}`);
        } catch (error: any) {
            currentFailure++;
            addLog("error", `Email ${i}/${count} failed: ${error.message}`);
        }
        
        const newProgress = Math.round((i / count) * 100);
        setProgress(newProgress);
        setStats({ success: currentSuccess, failure: currentFailure });

        // Small delay between sends to avoid rate limiting and allow UI updates
        if (i < count) await new Promise(resolve => setTimeout(resolve, 300));
    }

    setIsSending(false);
    if (currentFailure === 0) {
        toast.success(`Batch complete: ${currentSuccess} emails sent successfully.`);
    } else {
        toast.warning(`Batch complete: ${currentSuccess} success, ${currentFailure} failures.`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Configuration Panel */}
      <div className="lg:col-span-2 space-y-6">
        <Card className="border-border shadow-md bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Send className="h-5 w-5 text-primary" />
              </div>
              <div>
                <CardTitle>Mail Dispatcher</CardTitle>
                <CardDescription>Send bulk emails via Native Microsoft Graph API</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="from-email" className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-muted-foreground" /> From Email (Sender)
                </Label>
                <Input 
                  id="from-email"
                  placeholder="sender@domain.com" 
                  value={fromUser} 
                  onChange={(e) => setFromUser(e.target.value)}
                  disabled={isSending}
                />
                <p className="text-[10px] text-muted-foreground italic">Must be a valid account in your tenant.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="to-email" className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" /> To Email (Recipient)
                </Label>
                <Input 
                  id="to-email"
                  placeholder="recipient@example.com" 
                  value={targetUser} 
                  onChange={(e) => setTargetUser(e.target.value)}
                  disabled={isSending}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="subject">Subject</Label>
              <Input 
                id="subject"
                placeholder="Enter email subject" 
                value={subject} 
                onChange={(e) => setSubject(e.target.value)}
                disabled={isSending}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="message">Message Body (Raw HTML/Text)</Label>
              <Textarea 
                id="message"
                placeholder="Type your message here..." 
                className="min-h-[150px] resize-none"
                value={message} 
                onChange={(e) => setMessage(e.target.value)}
                disabled={isSending}
              />
              <p className="text-[10px] text-muted-foreground">Line breaks will be automatically converted to &lt;br&gt; tags.</p>
            </div>

            <div className="flex items-end gap-4">
              <div className="space-y-2 w-32">
                <Label htmlFor="count">Send Count</Label>
                <Input 
                  id="count"
                  type="number" 
                  min={1} 
                  max={50} 
                  value={count} 
                  onChange={(e) => setCount(Number(e.target.value))}
                  disabled={isSending}
                />
              </div>
              <Button 
                className="flex-1 gap-2 h-10 shadow-lg" 
                onClick={handleBatchSend} 
                disabled={isSending}
              >
                {isSending ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Layers className="h-4 w-4" />
                )}
                {isSending ? `Sending (${progress}%)` : `Dispatch ${count} Trusted Emails`}
              </Button>
            </div>

            <div className="mt-6 p-4 rounded-xl bg-primary/5 border border-primary/10 flex items-start gap-3">
              <div className="mt-0.5">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-primary">Microsoft Graph API Security</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Sent via authenticated app credentials. No SPF/DKIM setup required for internal delivery. 
                  <strong> "Save To Sent Items"</strong> is disabled to prevent mailbox clutter.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress & Logs Panel */}
      <div className="space-y-6">
        <Card className="border-border shadow-md bg-card/30 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <History className="h-4 w-4" /> Batch Delivery Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">Total Completion</span>
                <span className="font-semibold">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-center">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Success</p>
                <p className="text-xl font-bold text-emerald-600">{stats.success}</p>
              </div>
              <div className="p-3 rounded-lg bg-destructive/5 border border-destructive/10 text-center">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Failed</p>
                <p className="text-xl font-bold text-red-600">{stats.failure}</p>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
               <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-widest">Live Activity Log</Label>
               <ScrollArea className="h-[380px] pr-4">
                 <div className="space-y-3">
                   {logs.map(log => (
                     <div key={log.id} className="flex gap-3 items-start animate-in slide-in-from-left-2 duration-300">
                       <div className="mt-1">
                         {log.status === "success" ? (
                           <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                         ) : (
                           <XCircle className="h-3.5 w-3.5 text-red-500" />
                         )}
                       </div>
                       <div className="flex-1 space-y-0.5">
                         <div className="flex items-center justify-between">
                           <Badge variant={log.status === "success" ? "secondary" : "destructive"} className="text-[8px] h-3 px-1.5 py-0 uppercase">
                             {log.status}
                           </Badge>
                           <span className="text-[10px] text-muted-foreground">{log.time}</span>
                         </div>
                         <p className="text-xs text-foreground/80 leading-snug">{log.message}</p>
                       </div>
                     </div>
                   ))}
                   {logs.length === 0 && (
                     <div className="py-20 text-center opacity-20">
                       <History className="h-8 w-8 mx-auto mb-2" />
                       <p className="text-xs">Waiting for dispatch...</p>
                     </div>
                   )}
                 </div>
               </ScrollArea>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SendMailTab;
