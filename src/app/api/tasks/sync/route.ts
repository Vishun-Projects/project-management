import { NextResponse } from 'next/server';
import { moveTask, createTask } from '@/app/actions';
import { SyncAction } from '@/lib/sync/SyncManager';

export async function POST(req: Request) {
  try {
    const { action, payload } = await req.json();

    switch (action as SyncAction) {
      case 'MOVE_TASK':
        await moveTask(payload.taskId, payload.columnId);
        break;
      
      case 'CREATE_TASK': {
        const formData = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          if (value !== null && value !== undefined) {
            formData.append(key, value.toString());
          }
        });
        await createTask(formData);
        break;
      }

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[Sync API Error]", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
