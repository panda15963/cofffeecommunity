"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCheck, Heart, MessageCircle, UserPlus } from "lucide-react";
import {
  getNotificationsAction,
  markNotificationsReadAction,
} from "@/app/actions/social";
import { useLocale } from "@/lib/i18n/LocaleContext";
import type { AppNotification } from "@/lib/domain/types";

export function NotificationBell() {
  const { pick } = useLocale();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    getNotificationsAction().then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setItems(res.data);
      }
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = items.filter((n) => !n.is_read).length;

  async function handleToggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && unreadCount > 0) {
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      await markNotificationsReadAction();
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label={pick("알림", "Notifications")}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface text-[#6e6056] transition hover:bg-surface-muted hover:text-espresso"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xl z-50">
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-2.5">
            <span className="text-xs font-bold text-espresso">
              {pick("커뮤니티 알림", "Notifications")}
            </span>
            {items.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#7c6d63]">
                <CheckCheck className="h-3 w-3 text-emerald-600" />
                {pick(`최신 ${items.length}건`, `Latest ${items.length}`)}
              </span>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-border-subtle/60">
            {!loaded ? (
              <div className="p-4 text-center text-xs text-[#8a7c71]">
                {pick("알림 불러오는 중...", "Loading notifications...")}
              </div>
            ) : items.length === 0 ? (
              <div className="p-5 text-center text-xs text-[#8a7c71]">
                {pick("아직 새로운 알림이 없습니다.", "No notifications yet.")}
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-2.5 px-4 py-3 text-xs hover:bg-surface-muted/50"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-background">
                    {item.type === "like" && (
                      <Heart className="h-3.5 w-3.5 text-rose-500" />
                    )}
                    {item.type === "comment" && (
                      <MessageCircle className="h-3.5 w-3.5 text-caramel" />
                    )}
                    {item.type === "follow" && (
                      <UserPlus className="h-3.5 w-3.5 text-origin" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-espresso leading-snug">{item.message}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
