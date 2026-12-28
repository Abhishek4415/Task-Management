"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Notification {
  id: string;
  task_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationResponse {
  notifications: Notification[];
  unread_count: number;
}

interface Props {
  onUpdate: () => Promise<void>;
}

export default function NotificationBell({ onUpdate }: Props) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let initialized = false;
    let latestId: string | undefined;
    let timer: ReturnType<typeof setTimeout>;

    async function fetchNotifications() {
      try {
        const data = await api<NotificationResponse>("/notifications");

        if (!active) return;

        setNotifications(data.notifications);
        setUnread(data.unread_count);

        const currentId = data.notifications[0]?.id;

        if (initialized && currentId !== latestId) {
          await onUpdate();
        }

        latestId = currentId;
        initialized = true;

        if (active) setError("");
      } catch {
        if (active) setError("Unable to refresh notifications");
      } finally {
        if (active) {
          timer = setTimeout(fetchNotifications, 10000);
        }
      }
    }

    void fetchNotifications();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [onUpdate]);

  async function markRead(id?: string) {
    try {
      const endpoint = id
        ? `/notifications/${id}/read`
        : "/notifications/read-all";

      await api(endpoint, { method: "PATCH" });

      setNotifications(previous =>
        previous.map(item =>
          !id || item.id === id
            ? { ...item, is_read: true }
            : item
        )
      );

      setUnread(previous =>
        id ? Math.max(0, previous - 1) : 0
      );

      setError("");
    } catch {
      setError("Unable to update notification");
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        aria-label={`Notifications, ${unread} unread`}
        aria-expanded={open}
        className="relative rounded-lg border bg-white p-2"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21a2 2 0 0 0 4 0" />
        </svg>

        {unread > 0 && (
          <span className="absolute -right-2 -top-2 rounded-full bg-red-500 px-1.5 text-xs text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-3 w-80 max-w-[85vw] rounded-xl border bg-white shadow-lg">
          <div className="flex items-center justify-between border-b p-4">
            <h3 className="font-semibold">Notifications</h3>

            {unread > 0 && (
              <button
                onClick={() => markRead()}
                className="text-xs text-blue-600"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {error && (
              <p className="p-3 text-sm text-red-600">{error}</p>
            )}

            {notifications.length === 0 && !error && (
              <p className="p-5 text-center text-sm text-slate-500">
                No notifications
              </p>
            )}

            {notifications.map(item => (
              <button
                key={item.id}
                disabled={item.is_read}
                onClick={() => markRead(item.id)}
                className={`block w-full border-b p-4 text-left ${
                  item.is_read
                    ? "bg-white"
                    : "bg-blue-50 hover:bg-blue-100"
                }`}
              >
                <div className="flex items-start gap-2">
                  {!item.is_read && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                  )}

                  <div>
                    <p className="text-sm text-slate-800">
                      {item.message}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}