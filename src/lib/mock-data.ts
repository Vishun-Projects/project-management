import { UserData } from "@/types/user";

const emailBodies = [
  `<p>Hi Team,</p><p>Please find the action items from our Q2 Sprint Planning session below:</p><ul><li>Complete auth module refactor by Apr 20</li><li>Review CI/CD pipeline changes</li><li>Update documentation for new APIs</li></ul><p>Let me know if you have any questions.</p><p>Best,<br/>Michael</p>`,
  `<p>Sarah,</p><p>Great work on the design review. Here are my notes:</p><p>The new dashboard layout looks clean. I'd suggest adding more whitespace between the cards and using our updated color palette.</p><p>Overall, approved with minor changes.</p><p>— Lisa</p>`,
  `<p>Weekly standup notes for the week of April 7:</p><ol><li><strong>Sarah</strong>: Working on auth module, ETA Friday</li><li><strong>James</strong>: Bug fixes for payment flow</li><li><strong>Lisa</strong>: Design system updates</li></ol><p>No blockers reported.</p>`,
  `<p>Hi all,</p><p>We've updated the CI/CD pipeline with the following changes:</p><ul><li>Added parallel test execution</li><li>Reduced build time by 40%</li><li>New staging environment auto-deploy</li></ul><p>Please test your builds and report any issues.</p>`,
  `<p>Hey everyone! 🎉</p><p>We're planning a team offsite for June 2025. Details:</p><ul><li><strong>Date:</strong> June 15-17</li><li><strong>Location:</strong> Mountain View Resort</li><li><strong>Activities:</strong> Team building, workshops, hiking</li></ul><p>RSVP by May 1st please!</p>`,
  `<p>PR #342 - Auth Module Refactor</p><p>Changes reviewed. A few comments:</p><ul><li>Line 45: Consider using a guard clause here</li><li>Line 112: This could be simplified with optional chaining</li><li>Tests look good, 95% coverage</li></ul><p>Approved with suggestions.</p>`,
  `<p>Hi Sarah,</p><p>Please review and approve the attached budget for Q3. Key highlights:</p><ul><li>Infrastructure costs: $45,000</li><li>Tooling licenses: $12,000</li><li>Training budget: $8,000</li></ul><p>Approval needed by April 15th.</p>`,
  `<p><strong>URGENT</strong></p><p>Customer Acme Corp has escalated an issue with their API integration. Details:</p><ul><li>Error: 500 on /api/v2/orders endpoint</li><li>Started: April 12, 2:00 PM UTC</li><li>Impact: ~200 orders affected</li></ul><p>Please investigate ASAP.</p>`,
  `<p>Hi Sarah,</p><p>Here's the onboarding checklist for our new hire starting April 21:</p><ol><li>Set up dev environment</li><li>Grant repo access</li><li>Schedule intro meetings</li><li>Assign buddy (you!)</li></ol><p>Thanks for helping with onboarding!</p>`,
  `<p>Monthly Engineering Report - March 2025</p><p><strong>Highlights:</strong></p><ul><li>Shipped 3 major features</li><li>Reduced P1 incidents by 60%</li><li>Team velocity up 15%</li></ul><p>Full report attached.</p>`,
];

export const mockUserData: UserData = {
  user: {
    id: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    displayName: "Sarah Johnson",
    mail: "sarah.johnson@company.com",
    jobTitle: "Senior Software Engineer",
    department: "Engineering",
    officeLocation: "Building 5, Floor 3",
    mobilePhone: "+1 (555) 123-4567",
    accountEnabled: true,
    createdDateTime: "2022-03-15T08:00:00Z",
    lastSignInDateTime: "2025-04-13T09:30:00Z",
    userPrincipalName: "sarah.johnson@company.com",
    manager: { displayName: "Michael Chen", mail: "michael.chen@company.com" },
  },
  emails: Array.from({ length: 10 }, (_, i) => ({
    id: `msg-${i}`,
    subject: [
      "Q2 Sprint Planning - Action Items",
      "Re: Design Review Feedback",
      "Weekly Standup Notes - April 7",
      "New CI/CD Pipeline Updates",
      "Team Offsite - June 2025",
      "Code Review: Auth Module PR #342",
      "Budget Approval Required",
      "Re: Customer Escalation - Priority",
      "Onboarding Checklist for New Hire",
      "Monthly Engineering Report",
    ][i],
    from: {
      emailAddress: {
        name: ["Michael Chen", "Lisa Park", "DevOps Bot", "James Wilson", "HR Team", "GitHub", "Finance Dept", "Support Team", "Recruiter", "Analytics"][i],
        address: [`michael.chen`, `lisa.park`, `devops`, `james.wilson`, `hr`, `github-bot`, `finance`, `support`, `recruiter`, `analytics`][i] + "@company.com",
      },
    },
    receivedDateTime: new Date(Date.now() - i * 3600000 * (i + 1)).toISOString(),
    isRead: i > 2,
    body: { contentType: "html", content: emailBodies[i] },
    attachments: i === 6 ? [
      { id: "att-1", name: "Q3-Budget.xlsx", contentType: "application/vnd.ms-excel", size: 245000, isInline: false },
    ] : i === 9 ? [
      { id: "att-2", name: "Engineering-Report-March.pdf", contentType: "application/pdf", size: 1800000, isInline: false },
      { id: "att-3", name: "Metrics-Dashboard.png", contentType: "image/png", size: 520000, isInline: false },
    ] : [],
  })),
  totalEmails: 1247,
  events: [
    { id: "evt-1", subject: "Sprint Planning", start: { dateTime: "2025-04-14T10:00:00", timeZone: "UTC" }, end: { dateTime: "2025-04-14T11:00:00", timeZone: "UTC" }, onlineMeeting: { joinUrl: "https://teams.microsoft.com/meet/123" }, location: { displayName: "Conference Room A" } },
    { id: "evt-2", subject: "1:1 with Manager", start: { dateTime: "2025-04-14T14:00:00", timeZone: "UTC" }, end: { dateTime: "2025-04-14T14:30:00", timeZone: "UTC" }, onlineMeeting: { joinUrl: "https://teams.microsoft.com/meet/456" } },
    { id: "evt-3", subject: "Design Review", start: { dateTime: "2025-04-15T09:00:00", timeZone: "UTC" }, end: { dateTime: "2025-04-15T10:00:00", timeZone: "UTC" }, onlineMeeting: null },
    { id: "evt-4", subject: "All Hands Meeting", start: { dateTime: "2025-04-16T15:00:00", timeZone: "UTC" }, end: { dateTime: "2025-04-16T16:00:00", timeZone: "UTC" }, onlineMeeting: { joinUrl: "https://teams.microsoft.com/meet/789" } },
  ],
  teams: [
    { id: "t-1", displayName: "Engineering", description: "Core engineering team" },
    { id: "t-2", displayName: "Frontend Guild", description: "Frontend best practices" },
    { id: "t-3", displayName: "Project Alpha", description: "Cross-functional project team" },
    { id: "t-4", displayName: "DevOps", description: "Infrastructure and deployment" },
  ],
  chats: [
    {
      id: "chat-1",
      topic: null,
      chatType: "oneOnOne",
      lastMessagePreview: "Check this PR when you get a chance",
      memberName: "Amit Patel",
      messages: [
        { id: "cm-1", senderName: "Amit Patel", content: "Hey Sarah!", createdDateTime: "2025-04-13T08:00:00Z" },
        { id: "cm-2", senderName: "Sarah Johnson", content: "Hi Amit! What's up?", createdDateTime: "2025-04-13T08:01:00Z" },
        { id: "cm-3", senderName: "Amit Patel", content: "Check this PR when you get a chance", createdDateTime: "2025-04-13T08:02:00Z" },
        { id: "cm-4", senderName: "Sarah Johnson", content: "Sure, I'll take a look now", createdDateTime: "2025-04-13T08:05:00Z" },
        { id: "cm-5", senderName: "Amit Patel", content: "Thanks! Let me know if you have questions", createdDateTime: "2025-04-13T08:06:00Z" },
      ],
    },
    {
      id: "chat-2",
      topic: null,
      chatType: "oneOnOne",
      lastMessagePreview: "Reminder: Submit your timesheet by EOD",
      memberName: "HR Bot",
      messages: [
        { id: "cm-6", senderName: "HR Bot", content: "Hi Sarah, friendly reminder!", createdDateTime: "2025-04-12T09:00:00Z" },
        { id: "cm-7", senderName: "HR Bot", content: "Reminder: Submit your timesheet by EOD", createdDateTime: "2025-04-12T09:00:05Z" },
      ],
    },
    {
      id: "chat-3",
      topic: null,
      chatType: "oneOnOne",
      lastMessagePreview: "The deployment went through successfully",
      memberName: "James Wilson",
      messages: [
        { id: "cm-8", senderName: "James Wilson", content: "Hey, just deployed the hotfix", createdDateTime: "2025-04-12T17:00:00Z" },
        { id: "cm-9", senderName: "Sarah Johnson", content: "Great! Any issues?", createdDateTime: "2025-04-12T17:01:00Z" },
        { id: "cm-10", senderName: "James Wilson", content: "The deployment went through successfully", createdDateTime: "2025-04-12T17:02:00Z" },
      ],
    },
    {
      id: "chat-4",
      topic: "Project Alpha Standup",
      chatType: "group",
      lastMessagePreview: "Meeting moved to 3 PM",
      memberName: "Lisa Park +2",
      messages: [
        { id: "cm-11", senderName: "Lisa Park", content: "Hey team, quick update", createdDateTime: "2025-04-13T07:30:00Z" },
        { id: "cm-12", senderName: "Michael Chen", content: "Go ahead", createdDateTime: "2025-04-13T07:31:00Z" },
        { id: "cm-13", senderName: "Lisa Park", content: "Meeting moved to 3 PM", createdDateTime: "2025-04-13T07:32:00Z" },
      ],
    },
  ],
  files: [
    { id: "f-1", name: "Q2-Roadmap.pptx", lastModifiedDateTime: "2025-04-12T16:00:00Z", webUrl: "#", size: 2450000, file: { mimeType: "application/vnd.ms-powerpoint" } },
    { id: "f-2", name: "Architecture-Diagram.png", lastModifiedDateTime: "2025-04-11T10:30:00Z", webUrl: "#", size: 890000, file: { mimeType: "image/png" } },
    { id: "f-3", name: "Meeting Notes", lastModifiedDateTime: "2025-04-10T14:20:00Z", webUrl: "#", size: 0, folder: { childCount: 12 } },
    { id: "f-4", name: "Performance-Review.docx", lastModifiedDateTime: "2025-04-08T09:00:00Z", webUrl: "#", size: 340000, file: { mimeType: "application/vnd.ms-word" } },
    { id: "f-5", name: "Budget-2025.xlsx", lastModifiedDateTime: "2025-04-05T11:45:00Z", webUrl: "#", size: 1200000, file: { mimeType: "application/vnd.ms-excel" } },
  ],
  memberships: [
    { id: "g-1", displayName: "All Employees", "@odata.type": "#microsoft.graph.group" },
    { id: "g-2", displayName: "Engineering Team", "@odata.type": "#microsoft.graph.group" },
    { id: "g-3", displayName: "Global Admin", "@odata.type": "#microsoft.graph.directoryRole" },
    { id: "g-4", displayName: "Microsoft 365 E5", "@odata.type": "#microsoft.graph.group" },
  ],
};
