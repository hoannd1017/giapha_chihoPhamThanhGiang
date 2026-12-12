"use server";

import type { KeepAliveRunResult } from "@/types";
import { getProfile, getSupabase } from "@/utils/supabase/queries";
import { revalidatePath } from "next/cache";

const ALLOWED_INTERVALS = [3, 5];

export async function updateKeepAliveSettings(input: {
  enabled: boolean;
  intervalDays: number;
}) {
  const profile = await getProfile();
  if (profile?.role !== "admin") {
    return { error: "Chỉ quản trị viên mới có thể thay đổi cài đặt." };
  }

  const enabled = Boolean(input.enabled);
  const intervalDays = Number(input.intervalDays);

  if (!ALLOWED_INTERVALS.includes(intervalDays)) {
    return { error: "Tần suất không hợp lệ. Chỉ chấp nhận 3 hoặc 5 ngày." };
  }

  const supabase = await getSupabase();
  const { error } = await supabase
    .from("app_settings")
    .update({
      keep_alive_enabled: enabled,
      keep_alive_interval_days: intervalDays,
    })
    .eq("id", 1);

  if (error) {
    console.error("Failed to update keep-alive settings:", error);
    return { error: error.message };
  }

  revalidatePath("/dashboard/settings");
  return { success: true };
}

export async function runKeepAliveNow() {
  const profile = await getProfile();
  if (profile?.role !== "admin") {
    return { error: "Chỉ quản trị viên mới có thể chạy kiểm tra." };
  }

  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("run_keep_alive", {
    p_force: true,
  });

  if (error) {
    console.error("Failed to run keep-alive:", error);
    return { error: error.message };
  }

  revalidatePath("/dashboard/settings");
  return { success: true, result: data as KeepAliveRunResult };
}
