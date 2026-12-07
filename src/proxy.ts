import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

/** Paths inside the app that need a signed-in user. Everything else is public. */
const PROTECTED = ["/admin", "/app/post", "/app/saved", "/app/chats", "/app/profile", "/app/onboarding", "/app/landlord"];
const PUBLIC_EXCEPTIONS = ["/app/landlord/signup"];

export async function proxy(request: NextRequest) {
  const url = supabaseUrl;
  const key = supabaseKey;
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const path = request.nextUrl.pathname;
  const needsAuth = PROTECTED.some((p) => path.startsWith(p)) && !PUBLIC_EXCEPTIONS.includes(path);

  if (needsAuth && !data.user) {
    const to = request.nextUrl.clone();
    to.pathname = "/app/sign-in";
    to.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(to);
  }
  return response;
}

export const config = { matcher: ["/app/:path*", "/admin/:path*"] };
