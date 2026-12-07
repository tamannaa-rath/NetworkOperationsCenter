// A user who can be picked as an incident assignee (GET /api/users/assignable).
export interface AssignableUser {
  id: number;
  name: string;
  role: "admin" | "operator";
}