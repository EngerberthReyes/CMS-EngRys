import { NextResponse } from "next/server";

export const GET = async (request) => {
  try {
    const teniaCookie = Boolean(
      request.cookies.get("cookieInformacion")?.value,
    );

    const response = NextResponse.json(
      {
        ok: true,
        mensaje: "Cookie eliminada",
        teniaCookie,
      },
      { status: 200 },
    );

    response.cookies.delete("cookieInformacion");

    return response;
  } catch (error) {
    console.error("Error al eliminar la cookie de sesión:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al cerrar sesión." },
      { status: 500 },
    );
  }
};
