import { createClient } from '@/lib/supabase/client';
import { QueryClient } from '@tanstack/react-query';

export class RealtimeManager {
  private static supabase = createClient();

  /**
   * Subscribes to changes for a specific project's tasks.
   * When a remote change is detected, it invalidates the relevant TanStack Query caches.
   */
  static subscribeToProject(projectId: string, queryClient: QueryClient) {
    if (!projectId) return null;

    console.log(`[RealtimeManager] Subscribing to project: ${projectId}`);

    const channel = this.supabase
      .channel(`project-tasks:${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `project_id=eq.${projectId}`
        },
        (payload) => {
          console.log(`[RealtimeManager] Remote update detected for project ${projectId}:`, payload.eventType);
          
          // Invalidate the tasks query to trigger a background refetch
          // This ensures that user B's screen updates when user A moves a card
          queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
          
          // Also invalidate summary queries if needed
          // queryClient.invalidateQueries({ queryKey: ["tasks-summary", projectId] });
        }
      )
      .subscribe();

    return channel;
  }
}
