"use client";

import {
  runKeepAliveNow,
  updateKeepAliveSettings,
} from "@/app/actions/settings";
import type { KeepAliveSettings as KeepAliveSettingsData } from "@/types";
import { CalendarClock, CheckCircle2, Loader2, Play, Save } from "lucide-react";
import { useState } from "react";

interface Notification {
  message: string;
  type: "success" | "error" | "info";
}

const formatDate = (value: string | null) => {
  if (!value) return "Chưa chạy lần nào";
  return new Date(value).toLocaleString("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
  });
};

export default function KeepAliveSettings({
  initial,
}: {
  initial: KeepAliveSettingsData;
}) {
  const [enabled, setEnabled] = useState(initial.keep_alive_enabled);
  const [intervalDays, setIntervalDays] = useState(
    initial.keep_alive_interval_days,
  );
  const [lastRunAt, setLastRunAt] = useState(
    initial.keep_alive_last_run_at,
  );
  const [lastStatus, setLastStatus] = useState(
    initial.keep_alive_last_status,
  );
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [notification, setNotification] = useState<Notification | null>(null);

  const showNotification = (
    message: string,
    type: Notification["type"] = "info",
  ) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const nextDue = lastRunAt
    ? new Date(
        new Date(lastRunAt).getTime() + intervalDays * 24 * 60 * 60 * 1000,
      )
    : null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const result = await updateKeepAliveSettings({ enabled, intervalDays });
      if (result?.error) {
        showNotification(result.error, "error");
        return;
      }
      showNotification("Đã lưu cài đặt lịch giữ hoạt động.", "success");
    } catch (error: unknown) {
      showNotification(
        error instanceof Error ? error.message : "Lỗi không xác định.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleRunNow = async () => {
    setRunning(true);
    try {
      const result = await runKeepAliveNow();
      if (result?.error) {
        showNotification(result.error, "error");
        return;
      }
      if (result?.result) {
        setLastRunAt(result.result.last_run_at);
        setLastStatus("ok");
      }
      showNotification(
        "Đã chạy kiểm tra. Supabase vừa nhận một truy vấn hoạt động.",
        "success",
      );
    } catch (error: unknown) {
      showNotification(
        error instanceof Error ? error.message : "Lỗi không xác định.",
        "error",
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            notification.type === "success"
              ? "bg-emerald-50/90 border-emerald-200 text-emerald-800"
              : notification.type === "error"
                ? "bg-red-50/90 border-red-200 text-red-800"
                : "bg-amber-50/90 border-amber-200 text-amber-800"
          }`}
        >
          {notification.message}
        </div>
      )}

      <div className="card-feature">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl shrink-0">
            <CalendarClock className="size-6" />
          </div>
          <div>
            <h2 className="text-xl font-serif font-bold text-stone-800">
              Tự động giữ Supabase hoạt động
            </h2>
            <p className="text-stone-500 text-sm mt-1 leading-relaxed">
              Hệ thống sẽ tự gọi API và truy vấn nhẹ vào Supabase theo lịch để
              tránh dự án Free bị tạm dừng sau 7 ngày không hoạt động.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-stone-200/70 bg-white/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Trạng thái
            </p>
            <span
              className={`inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-md text-xs font-medium border ${
                enabled
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : "bg-stone-100 text-stone-600 border-stone-200"
              }`}
            >
              <CheckCircle2 className="size-3.5" />
              {enabled ? "Đang bật" : "Đang tắt"}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200/70 bg-white/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Lần chạy gần nhất
            </p>
            <p className="mt-2 text-sm font-medium text-stone-800">
              {formatDate(lastRunAt)}
            </p>
            {lastStatus && (
              <p className="text-xs text-stone-400 mt-0.5">
                Trạng thái: {lastStatus}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-stone-200/70 bg-white/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Dự kiến lần kế tiếp
            </p>
            <p className="mt-2 text-sm font-medium text-stone-800">
              {nextDue ? formatDate(nextDue.toISOString()) : "Sẽ chạy ở lần đầu"}
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200/70 bg-white/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Tần suất
            </p>
            <p className="mt-2 text-sm font-medium text-stone-800">
              Mỗi {intervalDays} ngày một lần
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-5">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200/70 bg-white/60 p-4">
            <div>
              <p className="text-sm font-semibold text-stone-800">
                Bật lịch tự động
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Khi tắt, hệ thống sẽ không tự chạy keep-alive.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => setEnabled((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                enabled ? "bg-amber-600" : "bg-stone-300"
              }`}
            >
              <span
                className={`inline-block size-5 rounded-full bg-white shadow transition-transform ${
                  enabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          <div>
            <p className="text-sm font-semibold text-stone-800 mb-2">
              Chọn tần suất
            </p>
            <div className="flex flex-wrap gap-3">
              {[3, 5].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setIntervalDays(days)}
                  className={`px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                    intervalDays === days
                      ? "bg-amber-50 border-amber-300 text-amber-800 ring-1 ring-amber-300"
                      : "bg-white/60 border-stone-200 text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  Mỗi {days} ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row justify-end gap-3">
          <button
            type="button"
            onClick={handleRunNow}
            disabled={running || saving}
            className="btn disabled:opacity-60"
          >
            {running ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Play className="size-4" />
            )}
            Chạy kiểm tra ngay
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || running}
            className="btn-primary disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            Lưu cài đặt
          </button>
        </div>

        <div className="mt-6 rounded-2xl bg-stone-50 border border-stone-200/70 p-4">
          <p className="text-xs text-stone-500 leading-relaxed">
            <strong className="text-stone-700">Cách hoạt động:</strong> Vercel
            Cron gọi <code className="font-mono">/api/keep-alive</code> mỗi ngày
            một lần. Endpoint chỉ thực hiện truy vấn khi đã tới hạn theo tần
            suất bạn chọn (3 hoặc 5 ngày). Với môi trường tự host (Docker), hãy
            dùng một bộ lập lịch bên ngoài (ví dụ cron-job.org) gọi vào cùng
            đường dẫn này.
          </p>
        </div>
      </div>
    </div>
  );
}
