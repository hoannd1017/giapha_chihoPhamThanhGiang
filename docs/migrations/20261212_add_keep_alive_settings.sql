-- ==========================================
-- KEEP-ALIVE / AUTO KEEP-ACTIVE SETTINGS
-- Giữ dự án Supabase Free không bị tạm dừng sau 7 ngày không hoạt động.
-- ==========================================

-- Bảng cấu hình (singleton, id = 1)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id INT PRIMARY KEY DEFAULT 1,
  keep_alive_enabled BOOLEAN NOT NULL DEFAULT false,
  keep_alive_interval_days INT NOT NULL DEFAULT 5,
  keep_alive_last_run_at TIMESTAMPTZ,
  keep_alive_last_status TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT app_settings_singleton CHECK (id = 1),
  CONSTRAINT app_settings_interval_check CHECK (keep_alive_interval_days IN (3, 5))
);

INSERT INTO public.app_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view app settings" ON public.app_settings;
CREATE POLICY "Admins can view app settings" ON public.app_settings FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can insert app settings" ON public.app_settings;
CREATE POLICY "Admins can insert app settings" ON public.app_settings FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update app settings" ON public.app_settings;
CREATE POLICY "Admins can update app settings" ON public.app_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP TRIGGER IF EXISTS tr_app_settings_updated_at ON public.app_settings;
CREATE TRIGGER tr_app_settings_updated_at BEFORE UPDATE ON public.app_settings FOR EACH ROW EXECUTE PROCEDURE public.handle_updated_at();

-- RPC: chạy keep-alive. SECURITY DEFINER để cron (anon) có thể gọi.
-- p_force = true: bỏ qua kiểm tra tần suất (dùng cho nút "Chạy kiểm tra ngay").
CREATE OR REPLACE FUNCTION public.run_keep_alive(p_force boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s public.app_settings;
  v_now timestamptz := now();
  v_due boolean;
BEGIN
  SELECT * INTO s FROM public.app_settings WHERE id = 1;
  IF NOT FOUND THEN
    INSERT INTO public.app_settings (id) VALUES (1) RETURNING * INTO s;
  END IF;

  IF NOT s.keep_alive_enabled AND NOT p_force THEN
    RETURN jsonb_build_object(
      'status', 'disabled',
      'enabled', s.keep_alive_enabled,
      'interval_days', s.keep_alive_interval_days,
      'last_run_at', s.keep_alive_last_run_at
    );
  END IF;

  v_due := p_force
    OR s.keep_alive_last_run_at IS NULL
    OR v_now >= s.keep_alive_last_run_at + make_interval(days => s.keep_alive_interval_days);

  IF NOT v_due THEN
    RETURN jsonb_build_object(
      'status', 'not_due',
      'enabled', s.keep_alive_enabled,
      'interval_days', s.keep_alive_interval_days,
      'last_run_at', s.keep_alive_last_run_at
    );
  END IF;

  -- Truy vấn nhẹ để tạo hoạt động trên database (tránh bị pause)
  PERFORM 1 FROM public.profiles LIMIT 1;

  UPDATE public.app_settings
  SET keep_alive_last_run_at = v_now,
      keep_alive_last_status = 'ok',
      updated_at = v_now
  WHERE id = 1;

  RETURN jsonb_build_object(
    'status', 'ran',
    'enabled', s.keep_alive_enabled,
    'interval_days', s.keep_alive_interval_days,
    'last_run_at', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.run_keep_alive(boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.run_keep_alive(boolean) TO anon, authenticated;
