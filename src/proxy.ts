import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

/**
 * Lapis pertama saja (cepat, tanpa database): tanpa cookie sesi -> ke /masuk.
 * Pemeriksaan sebenarnya ada di layout /guru dan di setiap server action (requireTeacher).
 */
export function proxy(req: NextRequest) {
  if (!getSessionCookie(req)) {
    const url = req.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/guru/:path*", "/petugas/:path*", "/api/ekspor/:path*"] };
