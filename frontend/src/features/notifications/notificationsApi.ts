import { apiRequest } from "../../shared/api/client";

export interface AppNotification {
  id: string;
  ticket_id: string | null;
  title: string;
  message: string;
  notif_type: string;
  is_read: boolean;
  created_at: string;
}

export const notificationsApi = {
  list: () => apiRequest<AppNotification[]>("/notifications"),
  markRead: (id: string) =>
    apiRequest<AppNotification>(`/notifications/${id}/read`, {
      method: "PATCH",
    }),
  markAllRead: () =>
    apiRequest<{ status: string }>("/notifications/read-all", {
      method: "POST",
    }),
};
