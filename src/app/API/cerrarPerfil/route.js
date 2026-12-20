import { stringifyCookie } from "cookie";
import { NextResponse } from "next/server";

export const GET = async (request) => {
  try {
    const teniaCookie = Boolean(
      request.cookies.get("cookieInformacion")?.value,
    );

    const serialized = stringifyCookie("cookieInformacion", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 0,
      expires: new Date(0),
      path: "/",
    });

    const response = NextResponse.json(
      {
        ok: true,
        mensaje: "Cookie eliminada",
        teniaCookie,
      },
      { status: 200 },
    );

    response.headers.set("Set-Cookie", serialized);
    return response;
  } catch (error) {
    console.error("Error al eliminar la cookie de sesión:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al cerrar sesión." },
      { status: 500 },
    );
  }
};
