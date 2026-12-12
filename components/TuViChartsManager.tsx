"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { AdminUserData } from "@/types";

export interface TuViChartRow {
  user_id: string;
  updated_at: string | null;
}

export default function TuViChartsManager({
  initialUsers,
  initialCharts,
}: {
  initialUsers: AdminUserData[];
  initialCharts: TuViChartRow[];
}) {
  const [charts, setCharts] = useState<TuViChartRow[]>(initialCharts);
  const [deleting, setDeleting] = useState<string | null>(null);

  const chartMap = new Map(charts.map((c) => [c.user_id, c.updated_at]));
  const userIdSet = new Set(initialUsers.map((u) => u.id));
  const orphanCharts = charts.filter((c) => !userIdSet.has(c.user_id));

  const handleDelete = async (userId: string) => {
    if (!confirm("Xóa lá số của tài khoản này?")) return;
    setDeleting(userId);
    try {
      const res = await fetch(`/api/tuvi-data?user_id=${encodeURIComponent(userId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCharts((prev) => prev.filter((c) => c.user_id !== userId));
      } else {
        const body = await res.json().catch(() => ({}));
        alert((body as { error?: string })?.error ?? "Xóa thất bại");
      }
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      {initialUsers.length === 0 ? (
        <p className="text-stone-500">Chưa có tài khoản nào trong danh sách.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-stone-500 border-b">
                <th className="py-2 pr-4">Email / User</th>
                <th className="py-2 pr-4">Vai trò</th>
                <th className="py-2 pr-4">Lá số</th>
                <th className="py-2 pr-4">Cập nhật</th>
                <th className="py-2">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {initialUsers.map((u) => {
                const updatedAt = chartMap.get(u.id) ?? null;
                const hasChart = chartMap.has(u.id);
                return (
                  <tr key={u.id} className="border-b">
                    <td className="py-2 pr-4">
                      <div className="font-medium">{u.email}</div>
                      <div className="font-mono text-xs text-stone-400">{u.id}</div>
                    </td>
                    <td className="py-2 pr-4">{u.role}</td>
                    <td className="py-2 pr-4">
                      {hasChart ? (
                        <span className="text-emerald-600 font-medium">Đã lưu</span>
                      ) : (
                        <span className="text-stone-400">Chưa có</span>
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      {updatedAt ? new Date(updatedAt).toLocaleString("vi-VN") : "-"}
                    </td>
                    <td className="py-2">
                      {hasChart ? (
                        <button
                          onClick={() => handleDelete(u.id)}
                          disabled={deleting === u.id}
                          className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 disabled:opacity-50"
                        >
                          <Trash2 className="size-4" />
                          Xóa
                        </button>
                      ) : (
                        <span className="text-stone-300">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {orphanCharts.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-stone-700 mb-2">
            Lá số có trong DB nhưng không khớp danh sách tài khoản ({orphanCharts.length})
          </h3>
          <p className="text-xs text-stone-500 mb-2">
            Thường do RPC danh sách user không trả về tài khoản tương ứng (ví dụ thiếu hàm/quyền RPC, hoặc user không có profile). Có thể xóa để dọn.
          </p>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-stone-500 border-b">
                  <th className="py-2 pr-4">User ID</th>
                  <th className="py-2 pr-4">Cập nhật</th>
                  <th className="py-2">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {orphanCharts.map((c) => (
                  <tr key={c.user_id} className="border-b">
                    <td className="py-2 pr-4 font-mono text-xs text-stone-700">{c.user_id}</td>
                    <td className="py-2 pr-4">
                      {c.updated_at ? new Date(c.updated_at).toLocaleString("vi-VN") : "-"}
                    </td>
                    <td className="py-2">
                      <button
                        onClick={() => handleDelete(c.user_id)}
                        disabled={deleting === c.user_id}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 disabled:opacity-50"
                      >
                        <Trash2 className="size-4" />
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
