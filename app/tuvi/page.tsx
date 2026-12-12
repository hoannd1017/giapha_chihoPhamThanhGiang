import Link from "next/link";
import { redirect } from "next/navigation";
import { getProfile, getUser } from "@/utils/supabase/queries";

export default async function TuViPage() {
  const user = await getUser();
  if (!user) {
    redirect("/login");
  }

  const profile = await getProfile(user.id);
  const role = profile?.role;
  const allowed = role === "admin";

  if (!allowed) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen bg-black flex flex-col">
      <div className="px-4 py-2 flex items-center justify-between gap-3 text-sm text-stone-300 border-b border-stone-800">
        <Link href="/dashboard" className="inline-flex items-center gap-2 hover:text-white">
          ← Quay lại
        </Link>
        <div className="text-right leading-tight">
          <div className="text-stone-200">{user.email}</div>
          <div className="text-xs text-stone-400">Bản DOS (lưu cục bộ trong trình duyệt, không đồng bộ theo tài khoản)</div>
        </div>
      </div>
      <iframe
        src="/tuvi/tuvi.html"
        title="Tử Vi"
        className="w-full flex-1 border-0"
        allow="fullscreen; autoplay; cross-origin-isolated"
      />
    </div>
  );
}
