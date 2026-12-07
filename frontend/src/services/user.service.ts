import apiRequest from "./api";

import type { AssignableUser } from "../types/user.types";


// Admins and operators who can be assigned incidents.
export async function getAssignableUsers(): Promise<AssignableUser[]> {
  return apiRequest<AssignableUser[]>("/users/assignable");
}