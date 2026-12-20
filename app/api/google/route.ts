import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { begin, googleOn } from "@/lib/google";
export async function GET(req: Request) {
  if (!googleOn()) redirect("/login");
  const { url, cookie } = begin(new URL(req.url).searchParams.has("link"));
  (await cookies()).set("__Host-g", cookie, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  redirect(url);
}
