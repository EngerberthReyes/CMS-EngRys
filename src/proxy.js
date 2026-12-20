import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const secretKey = new TextEncoder().encode(JWT_SECRET);

export const proxy = async (request) => {
  const pathname = request.nextUrl.pathname;

  if (!pathname.includes("/perfil")) {
    return NextResponse.next();
  }

  const cookieValor = request.cookies.get("cookieInformacion")?.value;

  if (!cookieValor || typeof cookieValor !== "string") {
    return NextResponse.redirect(new URL("/iniciar_sesion", request.url));
  }

  try {
    const { payload } = await jwtVerify(cookieValor, secretKey);

    if (!payload) {
      const response = NextResponse.redirect(
        new URL("/iniciar_sesion", request.url),
      );
      response.cookies.delete("cookieInformacion");
      return response;
    }

    return NextResponse.next();
  } catch (error) {
    console.warn(
      "Error verificando sesión en proxy (/perfil):",
      error?.code || error?.message,
    );
    const response = NextResponse.redirect(
      new URL("/iniciar_sesion", request.url),
    );
    response.cookies.delete("cookieInformacion");
    return response;
  }
};
