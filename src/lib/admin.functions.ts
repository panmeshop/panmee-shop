import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(ctx: any) {
  const { data, error } = await ctx.supabase.rpc("has_role", {
    _user_id: ctx.userId,
    _role: "admin",
  });
  if (error) throw new Error(error.message || "role_check_failed");
  if (!data) throw new Error("forbidden");
}

export const adminCheck = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await (context as any).supabase.rpc("has_role", {
      _user_id: (context as any).userId,
      _role: "admin",
    });
    return { isAdmin: !!data };
  });

export const adminTodayHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const sb = (context as any).supabase;
    const [{ data: rows, error: rowsErr }, { data: stats, error: statsErr }] = await Promise.all([
      sb.rpc("admin_today_history"),
      sb.rpc("admin_today_provider_stats"),
    ]);
    if (rowsErr) throw new Error(rowsErr.message || "Failed to load history");
    if (statsErr) throw new Error(statsErr.message || "Failed to load stats");
    return {
      rows: (rows ?? []) as Array<{
        id: string;
        full_name: string;
        phone: string;
        aadhaar_last4: string | null;
        status: string;
        refund_status: string;
        api_route: string;
        pan_number: string | null;
        created_at: string;
      }>,
      stats: (stats ?? []) as Array<{
        api_route: string;
        success_count: number;
        total_count: number;
      }>,
    };
  });



export const adminListFailedToday = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_failed_searches_today");
    if (error) throw new Error(error.message || "Failed to load logs");
    type RawRow = {
      id: string;
      full_name: string;
      phone: string;
      aadhaar_last4: string | null;
      reason: string;
      created_at: string;
    };
    // Only the masked last 4 digits ever leave the server.
    const rows = ((data ?? []) as RawRow[]).map((r) => ({
      id: r.id,
      full_name: r.full_name,
      phone: r.phone,
      aadhaar_last4: r.aadhaar_last4,
      reason: r.reason,
      created_at: r.created_at,
    }));
    return { rows };


  });



export const adminListUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { search?: string }) => ({ search: (d?.search ?? "").slice(0, 100) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const authUsers: any[] = [];
    const pageSize = 1000;

    for (let page = 1; ; page += 1) {
      const { data: list, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: pageSize });
      if (error) throw new Error(error.message);
      const pageUsers = list?.users ?? [];
      authUsers.push(...pageUsers);
      if (pageUsers.length < pageSize) break;
    }

    const userIds = authUsers.map((u) => u.id).filter(Boolean);
    const profiles = new Map<string, { phone?: string | null; full_name?: string | null }>();
    const wallets = new Map<string, { balance?: number | null }>();

    for (let i = 0; i < userIds.length; i += 500) {
      const ids = userIds.slice(i, i + 500);

      const { data: profileRows, error: profileError } = await supabaseAdmin
        .from("profiles")
        .select("user_id, phone, full_name")
        .in("user_id", ids);
      if (profileError) throw new Error(profileError.message);
      for (const row of profileRows ?? []) profiles.set(row.user_id, row);

      const { data: walletRows, error: walletError } = await supabaseAdmin
        .from("wallets")
        .select("user_id, balance")
        .in("user_id", ids);
      if (walletError) throw new Error(walletError.message);
      for (const row of walletRows ?? []) wallets.set(row.user_id, row);
    }

    const search = (data.search || "").trim().toLowerCase();
    const users = authUsers
      .map((u) => {
        const profile = profiles.get(u.id);
        const wallet = wallets.get(u.id);
        return {
          user_id: u.id,
          email: String(u.email ?? ""),
          phone: String(profile?.phone ?? ""),
          full_name: String(profile?.full_name ?? ""),
          balance: Number(wallet?.balance ?? 0),
          created_at: String(u.created_at ?? ""),
        };
      })
      .filter((u) =>
        !search ||
        u.email.toLowerCase().includes(search) ||
        u.phone.toLowerCase().includes(search) ||
        u.full_name.toLowerCase().includes(search) ||
        u.user_id === search,
      )
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return { users };
  });

export const adminAdjustWallet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; amount: number; type: "credit" | "debit"; note?: string }) => {
    if (!d?.userId) throw new Error("invalid_user");
    const amt = Number(d.amount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > 1000000) throw new Error("invalid_amount");
    if (d.type !== "credit" && d.type !== "debit") throw new Error("invalid_type");
    return { userId: d.userId, amount: Math.round(amt * 100) / 100, type: d.type, note: (d.note || "").slice(0, 200) };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: rows, error } = await (context as any).supabase.rpc("admin_wallet_adjust", {
      p_user_id: data.userId,
      p_amount: data.amount,
      p_type: data.type,
      p_note: data.note,
    });
    if (error) {
      const msg = error.message || "";
      if (msg.includes("insufficient_balance")) throw new Error("User ke pass itna balance nahi hai");
      if (msg.includes("forbidden")) throw new Error("Sirf admin allowed hai");
      throw new Error(msg || "Adjust failed");
    }
    const row = Array.isArray(rows) ? rows[0] : rows;
    return { balance: Number(row?.balance ?? 0) };
  });

export const adminGetPanCharge = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("get_pan_charge");
    if (error) throw new Error(error.message);
    return { amount: Number(data ?? 100) };
  });

export const adminSetPanCharge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { amount: number }) => {
    const a = Number(d?.amount);
    if (!Number.isFinite(a) || a <= 0 || a > 100000) throw new Error("invalid_amount");
    return { amount: Math.round(a * 100) / 100 };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_pan_charge", {
      p_amount: data.amount,
    });
    if (error) throw new Error(error.message);
    return { amount: Number(res ?? data.amount) };
  });

export const adminGetMinTopup = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("get_min_topup");
    if (error) throw new Error(error.message);
    return { amount: Number(data ?? 1) };
  });

export const adminSetMinTopup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { amount: number }) => {
    const a = Number(d?.amount);
    if (!Number.isFinite(a) || a < 1 || a > 100000) throw new Error("invalid_amount");
    return { amount: Math.round(a * 100) / 100 };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_min_topup", {
      p_amount: data.amount,
    });
    if (error) throw new Error(error.message);
    return { amount: Number(res ?? data.amount) };
  });

export const adminGetNotification = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_notification");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      enabled: !!row?.enabled,
      banner: String(row?.banner ?? ""),
      version: Number(row?.version ?? 0),
    };
  });

export const adminSetNotificationEnabled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { enabled: boolean }) => ({ enabled: !!d?.enabled }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_notification_enabled", {
      p_enabled: data.enabled,
    });
    if (error) throw new Error(error.message);
    return { enabled: !!res };
  });

export const adminSetNotificationBanner = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { banner: string }) => {
    const b = String(d?.banner ?? "");
    if (b.length > 2000000) throw new Error("banner_too_large");
    return { banner: b };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_notification_banner", {
      p_banner: data.banner,
    });
    if (error) throw new Error(error.message);
    return { version: Number(res ?? 0) };
  });

export const adminGetPanFinder = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_panfinder");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      enabled: row?.enabled == null ? true : !!row.enabled,
      message: String(row?.message ?? ""),
      version: Number(row?.version ?? 0),
    };
  });

export const adminSetPanFinderEnabled = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { enabled: boolean }) => ({ enabled: !!d?.enabled }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_panfinder_enabled", {
      p_enabled: data.enabled,
    });
    if (error) throw new Error(error.message);
    return { enabled: !!res };
  });

export const adminSetPanFinderMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { message: string }) => {
    const m = String(d?.message ?? "");
    if (m.length > 5000) throw new Error("message_too_large");
    return { message: m };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_panfinder_message", {
      p_message: data.message,
    });
    if (error) throw new Error(error.message);
    return { version: Number(res ?? 0) };
  });

export const adminGetPanFinderVisible = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_panfinder_visible");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      visible: row?.visible == null ? true : !!row.visible,
      version: Number(row?.version ?? 0),
    };
  });

export const adminSetPanFinderVisible = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { visible: boolean }) => ({ visible: !!d?.visible }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_panfinder_visible", {
      p_visible: data.visible,
    });
    if (error) throw new Error(error.message);
    return { visible: !!res };
  });

export const adminGetApiRoute = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_api_route");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      route: String(row?.route ?? "A"),
      version: Number(row?.version ?? 0),
    };
  });

export const adminSetApiRoute = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { route: string }) => {
    const r = String(d?.route ?? "").toUpperCase();
    if (!["A", "B", "C", "D"].includes(r)) throw new Error("invalid_route");
    return { route: r };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_api_route", {
      p_route: data.route,
    });
    if (error) throw new Error(error.message);
    return { route: data.route, version: Number(res ?? 0) };
  });


export const adminGetRouteAuto = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_route_auto");
    if (error) throw new Error(error.message);
    return { enabled: data === true };
  });

export const adminSetRouteAuto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { enabled: boolean }) => ({ enabled: !!d?.enabled }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_route_auto", {
      p_enabled: data.enabled,
    });
    if (error) throw new Error(error.message);
    return { enabled: res === true };
  });

export const adminGetSupportNumber = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_support_number");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      number: String(row?.number ?? "+919394723921"),
      version: Number(row?.version ?? 0),
    };
  });

export const adminSetSupportNumber = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { number: string }) => {
    const n = String(d?.number ?? "").trim().replace(/[\s-]/g, "");
    if (!/^\+?\d{10,15}$/.test(n)) throw new Error("invalid_number");
    return { number: n };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_support_number", {
      p_number: data.number,
    });
    if (error) throw new Error(error.message);
    return { number: data.number, version: Number(res ?? 0) };
  });


/* ===== Sweet (Independence Day) festive layer — admin controls ===== */

export const adminGetSweetSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_sweet_settings");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      flag: !!row?.flag_enabled,
      flowers: !!row?.flowers_enabled,
      song: !!row?.song_enabled,
      songUrl: String(row?.song_url ?? ""),
      version: Number(row?.version ?? 0),
    };
  });

export const adminSetSweetToggle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { kind: "flag" | "flowers" | "song"; enabled: boolean }) => {
    if (!["flag", "flowers", "song"].includes(d?.kind)) throw new Error("invalid_kind");
    return { kind: d.kind, enabled: !!d?.enabled };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const key =
      data.kind === "flag"
        ? "sweet_flag_enabled"
        : data.kind === "flowers"
          ? "sweet_flowers_enabled"
          : "sweet_song_enabled";
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_sweet_flag", {
      p_key: key,
      p_value: data.enabled as any,
    });
    if (error) throw new Error(error.message);
    return { enabled: data.enabled, version: Number(res ?? 0) };
  });

/** Called after the admin uploaded the file to storage from the browser. */
export const adminSetSweetSong = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { path: string }) => {
    const p = String(d?.path ?? "").trim();
    if (!p || p.includes("..") || p.startsWith("/")) throw new Error("invalid_path");
    return { path: p };
  })
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const SWEET_BUCKET = "sweet-audio";
    const SWEET_SIGNED_TTL = 60 * 60 * 24 * 365 * 5; // 5 years

    // remove any older song files — only one active song is kept
    const { data: files } = await supabaseAdmin.storage.from(SWEET_BUCKET).list("", { limit: 100 });
    const stale = (files ?? []).map((f: any) => f.name).filter((n: string) => n && n !== data.path);
    if (stale.length) await supabaseAdmin.storage.from(SWEET_BUCKET).remove(stale);

    const { data: signed, error: signErr } = await supabaseAdmin.storage
      .from(SWEET_BUCKET)
      .createSignedUrl(data.path, SWEET_SIGNED_TTL);
    if (signErr || !signed?.signedUrl) throw new Error(signErr?.message || "sign_failed");

    const { error } = await (context as any).supabase.rpc("admin_set_sweet_flag", {
      p_key: "sweet_song_url",
      p_value: signed.signedUrl as any,
    });
    if (error) throw new Error(error.message);
    return { songUrl: signed.signedUrl };
  });

export const adminDeleteSweetSong = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const SWEET_BUCKET = "sweet-audio";

    const { data: files } = await supabaseAdmin.storage.from(SWEET_BUCKET).list("", { limit: 100 });
    const names = (files ?? []).map((f: any) => f.name).filter(Boolean);
    if (names.length) {
      const { error: rmErr } = await supabaseAdmin.storage.from(SWEET_BUCKET).remove(names);
      if (rmErr) throw new Error(rmErr.message);
    }

    const sb = (context as any).supabase;
    const { error } = await sb.rpc("admin_set_sweet_flag", { p_key: "sweet_song_url", p_value: "" as any });
    if (error) throw new Error(error.message);
    await sb.rpc("admin_set_sweet_flag", { p_key: "sweet_song_enabled", p_value: false as any });
    return { ok: true };
  });

export const adminGetRegistrationFee = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const { data, error } = await (context as any).supabase.rpc("admin_get_registration_fee");
    if (error) throw new Error(error.message);
    const row = Array.isArray(data) ? data[0] : data;
    return {
      enabled: !!row?.enabled,
      amount: Number(row?.amount ?? 99),
    };
  });

export const adminSetRegistrationFee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { enabled?: boolean; amount?: number }) => ({
    enabled: d?.enabled == null ? null : !!d.enabled,
    amount: d?.amount == null ? null : Number(d.amount),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { data: res, error } = await (context as any).supabase.rpc("admin_set_registration_fee", {
      p_enabled: data.enabled,
      p_amount: data.amount,
    });
    if (error) throw new Error(error.message);
    const row = Array.isArray(res) ? res[0] : res;
    return { enabled: !!row?.enabled, amount: Number(row?.amount ?? 99) };
  });
