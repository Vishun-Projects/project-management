import { get, set } from 'idb-keyval';
import { toast } from 'sonner';

export type SyncAction = 'MOVE_TASK' | 'CREATE_TASK' | 'UPDATE_TASK' | 'DELETE_TASK';

export interface Mutation {
  id: string; // Internal queue ID
  action: SyncAction;
  payload: any;
  timestamp: number;
}

const QUEUE_KEY = 'mutation-sync-queue';

export class SyncManager {
  private static isProcessing = false;

  private static async getQueue(): Promise<Mutation[]> {
    return (await get<Mutation[]>(QUEUE_KEY)) || [];
  }

  private static async saveQueue(queue: Mutation[]) {
    await set(QUEUE_KEY, queue);
  }

  /**
   * Push a mutation to the queue and attempt immediate sync if online
   */
  static async push(action: SyncAction, payload: any) {
    const queue = await this.getQueue();
    const mutation: Mutation = {
      id: crypto.randomUUID(),
      action,
      payload,
      timestamp: Date.now(),
    };

    queue.push(mutation);
    await this.saveQueue(queue);

    if (navigator.onLine) {
      this.processQueue();
    } else {
      toast.info("Task saved locally. Will sync when back online.", {
        icon: '🛜',
        duration: 3000
      });
    }
  }

  /**
   * Drain the mutation queue when online
   */
  static async processQueue() {
    if (this.isProcessing || !navigator.onLine) return;
    
    const queue = await this.getQueue();
    if (queue.length === 0) return;

    this.isProcessing = true;
    console.log(`[SyncManager] Processing ${queue.length} mutations...`);

    const remainingMutations = [...queue];
    
    try {
      while (remainingMutations.length > 0) {
        const mutation = remainingMutations[0];
        
        // Execute the server action (using fetch or standard Server Action calls)
        const success = await this.executeMutation(mutation);
        
        if (success) {
          remainingMutations.shift();
          await this.saveQueue(remainingMutations);
        } else {
          // If a mutation fails persistently, we might need a dead-letter queue or retry logic
          // For now, we'll stop and wait for next online event
          console.error("[SyncManager] Mutation failed, stopping queue drain.");
          break;
        }
      }
      
      if (remainingMutations.length === 0) {
        toast.success("Synchronized successfully", { icon: '✅' });
      }
    } catch (error) {
      console.error("[SyncManager] Critical sync error:", error);
    } finally {
      this.isProcessing = false;
    }
  }

  private static async executeMutation(mutation: Mutation): Promise<boolean> {
    try {
      const response = await fetch('/api/tasks/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mutation),
      });

      return response.ok;
    } catch (e) {
      return false;
    }
  }
}

// Global listener for network restoration
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    SyncManager.processQueue();
  });
}
