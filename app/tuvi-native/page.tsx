import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile, getSupabase, getUser } from "@/utils/supabase/queries";

export default async function TuViNativePage() {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }

  const profile = await getProfile(user.id);
  const role = profile?.role;
  const allowed = role === "admin" || role === "editor" || role === "member";

  if (!allowed) {
    redirect("/dashboard");
  }

  const supabase = await getSupabase();
  const { data: chart } = await supabase
    .from("tuvi_charts")
    .select("updated_at")
    .eq("user_id", user.id)
    .maybeSingle();

  const updatedAt = chart?.updated_at
    ? new Date(chart.updated_at as string).toLocaleString("vi-VN")
    : null;

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <div className="px-4 py-2 flex items-center justify-between gap-3 text-sm text-stone-300 border-b border-stone-800">
        <Link href="/dashboard" className="inline-flex items-center gap-2 hover:text-white">
          ← Quay lại
        </Link>
        <div className="text-right leading-tight">
          <div className="text-stone-200">{user.email}</div>
          <div className="text-xs text-stone-400">
            {updatedAt ? `Lá số đã lưu: ${updatedAt}` : "Chưa có lá số đã lưu trên tài khoản này"}
          </div>
          <Link href="/tuvi-native" className="text-xs text-stone-500 hover:text-stone-300">
            Làm mới trạng thái
          </Link>
        </div>
      </div>
      <iframe
        src="/tuvi-native/index.html"
        title="Tử Vi Native"
        className="w-full flex-1 border-0"
        allow="fullscreen; autoplay; cross-origin-isolated"
      />
    </div>
  );
}
