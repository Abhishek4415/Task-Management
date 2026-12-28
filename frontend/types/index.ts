export type Role = "manager" | "employee";

export type TaskStatus =
  | "pending"
  | "in_progress"
  | "completed";

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface Employee {
  id: string;
  name: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assigned_to: string;
  created_by: string;
  assigned_by?: { name: string } | null;
  assignee?: { name: string } | null;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
}