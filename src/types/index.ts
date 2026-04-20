export interface User {
  id: string;
  short_id: string;
  name: string;
  email: string;
  password_hash?: string;
  roleId: string;
  role?: Role;
  status: string;
  img_url?: string | null;
  created_at?: string;
}

export interface Role {
  id: string;
  name: string;
  description?: string | null;
  permissions?: Permission[];
}

export interface Permission {
  id: string;
  name: string;
  key: string;
}

export interface Invitation {
  id: string;
  email: string;
  roleId: string;
  token: string;
  expiresAt: string | Date;
  status: 'Pending' | 'Accepted' | 'Expired';
  createdAt: string | Date;
  role?: Role;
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
  sprint_id?: string | null;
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
  projects?: { name: string } | null;
  tags?: string[] | null;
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

export interface Sprint {
  id: string;
  short_id: string;
  project_id: string;
  name: string;
  goal?: string | null;
  start_date: string | Date;
  end_date: string | Date;
  status: string;
  created_at: string;
  tasks?: Task[];
}

export interface Release {
  id: string;
  short_id: string;
  project_id: string;
  version: string;
  release_date: string | Date;
  status: string;
  notes?: string | null;
  created_at: string;
}
