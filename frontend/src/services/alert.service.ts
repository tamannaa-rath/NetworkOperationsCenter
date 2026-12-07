import apiRequest from "./api";

import type { 
    Alert,
    UpdateAlertRequest,
 } from "../types/alert.types";


export async function getAlerts(): Promise<Alert[]> {
  return apiRequest<Alert[]>("/alerts");
}

// The backend takes the acknowledging user from the login token.
export async function acknowledgeAlert(
  id: number
): Promise<Alert> {
  return apiRequest<Alert>(
    `/alerts/${id}/acknowledge`,
    {
      method: "POST",
    }
  );
}


export async function updateAlert(
        id: number,
        update: UpdateAlertRequest
        ): Promise<Alert> {
        return apiRequest<Alert>(`/alerts/${id}`, {
            method: "PUT",
            body: JSON.stringify(update),
        });
}