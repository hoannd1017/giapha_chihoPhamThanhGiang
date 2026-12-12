import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Endpoint được gọi tự động theo lịch (Vercel Cron hoặc bộ lập lịch bên ngoài)
// để tạo hoạt động trên Supabase, tránh dự án Free bị tạm dừng sau 7 ngày.
export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return NextResponse.json(
      { ok: false, error: "Missing Supabase configuration" },
      { status: 500 },
    );
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await supabase.rpc("run_keep_alive", {
      p_force: false,
    });

    if (!error) {
      return NextResponse.json({
        ok: true,
        result: data,
        time: new Date().toISOString(),
      });
    }

    // Fallback: nếu chưa chạy migration (chưa có hàm run_keep_alive),
    // vẫn tạo hoạt động bằng một truy vấn trực tiếp để giữ project không bị pause.
    const { error: pingError } = await supabase
      .from("profiles")
      .select("id")
      .limit(1);

    if (pingError) {
      console.error("Keep-alive failed:", error);
      return NextResponse.json(
        { ok: false, error: pingError.message },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      result: { status: "fallback" },
      warning: error.message,
      time: new Date().toISOString(),
    });
  } catch (err) {
    console.error("Keep-alive error:", err);
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
