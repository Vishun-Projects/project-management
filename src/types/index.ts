export interface User {
  id: string;
  short_id: string;
  name: string;
  email: string;
  password_hash?: string;
  role: string;
  status: string;
  img_url?: string | null;
  created_at?: string;
}

export interface Project {
  id: string;
  short_id: string;
  name: string;
  status: string;
  priority: string;
  priority_color: string;
  priorityColor?: string;
  owner: string;
  owner_img?: string | null;
  repository_url?: string | null;
  tech_stack?: string[];
  progress: number;
  created_at: string;
  tasks?: Task[];
}

export interface Task {
  id: string;
  short_id: string;
  project_id?: string | null;
  title: string;
  status: string;
  priority: string;
  assignee?: string | null;
  assignee_img?: string | null;
  column_id: string;
  type: string;
  epic_id?: string | null;
  story_points: number;
  due_date?: string | Date | null;
  pr_link?: string | null;
  description?: string | null;
  environment?: string | null;
  severity?: string | null;
  repro_steps?: string | null;
  acceptance_criteria?: string | null;
  created_at: string;
  subtasks?: Subtask[];
  comments?: Comment[];
}

export interface Epic {
  id: string;
  short_id: string;
  project_id: string;
  title: string;
  description?: string | null;
  status: string;
  created_at: string;
  tasks?: Task[];
}

export interface Subtask {
  id: string;
  task_id: string;
  title: string;
  is_completed: boolean;
  created_at: string;
}

export interface Comment {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
  users?: User | User[];
}

export interface Milestone {
  id: string;
  project_id: string;
  title: string;
  description?: string | null;
  status: string;
  due_date?: string | Date | null;
  created_at: string;
}

export interface Log {
  id: string;
  short_id: string;
  type: string;
  message: string;
  source: string;
  created_at: string;
}
