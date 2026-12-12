import KeepAliveSettings from "@/components/KeepAliveSettings";
import type { KeepAliveSettings as KeepAliveSettingsData } from "@/types";
import { getProfile, getSupabase } from "@/utils/supabase/queries";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function SettingsPage() {
  const profile = await getProfile();

  if (profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from("app_settings")
    .select("*")
    .eq("id", 1)
    .single();

  const missingTable =
    !!error && (error.code === "PGRST205" || error.code === "42P01");

  return (
    <main className="flex-1 overflow-auto bg-stone-50/50 flex flex-col pt-8 relative w-full">
      <div className="max-w-4xl mx-auto px-4 pb-8 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="mb-8">
          <h1 className="title">Cài đặt</h1>
          <p className="text-stone-500 mt-2 text-sm sm:text-base">
            Cấu hình lịch tự động giữ cơ sở dữ liệu Supabase luôn hoạt động.
          </p>
        </div>

        {missingTable ? (
          <div className="card-feature">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-100 text-amber-700 rounded-2xl shrink-0">
                <AlertTriangle className="size-6" />
              </div>
              <div>
                <h2 className="text-xl font-serif font-bold text-stone-800">
                  Chưa khởi tạo bảng cài đặt
                </h2>
                <p className="text-stone-500 text-sm mt-1 leading-relaxed">
                  Cơ sở dữ liệu hiện chưa có bảng{" "}
                  <code className="font-mono text-stone-700">app_settings</code>.
                  Hãy chạy file{" "}
                  <code className="font-mono text-stone-700">
                    docs/migrations/20261212_add_keep_alive_settings.sql
                  </code>{" "}
                  trong Supabase SQL Editor, hoặc mở trang Khởi tạo để sao chép
                  toàn bộ schema mới nhất.
                </p>
                <div className="mt-4">
                  <Link href="/setup" className="btn-primary inline-flex">
                    Mở trang Khởi tạo
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="card-feature">
            <p className="text-red-700 text-sm font-medium">
              Không đọc được cài đặt: {error.message}
            </p>
          </div>
        ) : (
          <KeepAliveSettings initial={data as KeepAliveSettingsData} />
        )}
      </div>
    </main>
  );
}
