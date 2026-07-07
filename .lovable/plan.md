## Fix: Admin users list capped at 1000

**Problem:** Admin panel me sirf 1000 users tak dikh rahe hain, chahe zyada ho. RPC `admin_list_users` internally 5000 tak return karta hai, lekin Supabase PostgREST ka default max-rows 1000 hai, isliye response 1000 pe cut ho jata hai.

**Fix (minimal, only this):**
`src/lib/admin.functions.ts` → `adminListUsers` handler me RPC call pe `.limit(100000)` add karna, taaki PostgREST ka 1000-row cap override ho jaye.

```ts
const { data: rows, error } = await (context as any).supabase
  .rpc("admin_list_users", { p_search: data.search || null })
  .limit(100000);
```

Bas. Koi aur file, UI, ya logic touch nahi hoga.

**Verify:** Admin panel refresh → saare users count sahi dikhega (badge me actual number).
