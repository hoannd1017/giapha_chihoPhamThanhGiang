import { redirect } from "next/navigation";
import { getIsAdmin, getSupabase } from "@/utils/supabase/queries";
import { AdminUserData } from "@/types";
import TuViChartsManager from "@/components/TuViChartsManager";

export default async function TuViChartsPage() {
  const isAdmin = await getIsAdmin();
  if (!isAdmin) {
    redirect("/dashboard");
  }

  const supabase = await getSupabase();

  const [usersRes, chartsRes] = await Promise.all([
    supabase.rpc("get_admin_users"),
    supabase.from("tuvi_charts").select("user_id, updated_at"),
  ]);

  const usersError = usersRes.error?.message ?? null;
  const chartsError = chartsRes.error?.message ?? null;

  const typedUsers = (usersRes.data as AdminUserData[]) || [];
  const typedCharts = (chartsRes.data ?? []).map((r) => ({
    user_id: (r as { user_id: string }).user_id,
    updated_at: (r as { updated_at: string | null }).updated_at ?? null,
  }));

  return (
    <main className="flex-1 overflow-auto bg-stone-50/50 flex flex-col pt-8 relative w-full">
      <div className="max-w-7xl mx-auto px-4 pb-8 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center">
          <div>
            <h1 className="title">Quản lý lá số Tử Vi</h1>
            <p className="text-stone-500 mt-2 text-sm sm:text-base">
              Danh sách tài khoản và trạng thái lá số đã lưu (mỗi tài khoản một lá số riêng).
            </p>
          </div>
        </div>
        {(usersError || chartsError) && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 space-y-1">
            {usersError && <div>Lỗi tải danh sách tài khoản: {usersError}</div>}
            {chartsError && <div>Lỗi tải lá số: {chartsError}</div>}
          </div>
        )}
        <div className="mb-4 text-sm text-stone-500">
          Tài khoản: {typedUsers.length} · Lá số đã lưu: {typedCharts.length}
        </div>
        <div className="bg-white rounded-2xl border border-stone-200/60 p-6 shadow-sm">
          <TuViChartsManager initialUsers={typedUsers} initialCharts={typedCharts} />
        </div>
      </div>
    </main>
  );
}
