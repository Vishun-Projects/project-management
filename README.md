# Jira-Lite Agile Cloud 🚀

An ultra-performant, high-fidelity Software Project Management platform configured explicitly for Agile Development teams. Originally forked from an industrial ERP template, this platform has been extensively modernized and tailored into a unified developer workspace.

## 🎯 Overall Intent & Vision
The core vision of Jira-Lite is to provide Engineering, Product, and QA teams a zero-clutter, highly responsive environment to plan sprints, track bugs, and manage software releases. We reject bloated enterprise terminology and focus on what matters: **Velocity, Clarity, and Collaboration**.

*   **Workspaces (Projects)**: High-level containers for product lines or major epic streams.
*   **Kanban Boards**: Dynamic drag-and-drop boards sub-divided by status (`Backlog`, `To Do`, `Code Review`, `QA`, `Done`) and categorized by ticket `type` (Features, Bugs, Chores).
*   **Diagnostics**: Built-in AI analytics to monitor bug-to-feature ratios and identify bottlenecks.

## 📦 Core Architecture
*   **Frontend Ecosystem:** Next.js 14 (App Router), React 18, Tailwind CSS, Lucide Icons.
*   **Database:** Supabase (PostgreSQL) - Accessed securely via Next.js Server Actions.
*   **Authentication:** BCrypt password hashing + JOSE JWT session cryptography (No reliance on heavy third-party Identity Providers).
*   **Aesthetic:** The "Zinc" high-density UI system natively supporting Dark Mode and developer-friendly typography.

## 💻 Workspaces (Upcoming Features)
The `Workspaces` module is our next major evolutionary step. It will act as the command center for individual software projects, containing:
1.  **Repository Sync Status:** Mock visualization of linked GitHub/GitLab repositories.
2.  **Epics & Sprints:** Transforming basic milestones into Agile sprint trackers with start/end dates and sprint velocity mapping.
3.  **Local Activity Stream:** Event logs filtered exclusively for the active workspace.
4.  **Team Allocation:** Displaying software engineers and testers specifically provisioned to the given workspace.

--
*Jira-Lite - Built for velocity.*
