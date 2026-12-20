import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "secret";

const verificarCookie = (request) => {
  const token = request.cookies.get("cookieInformacion")?.value;

  if (!token) {
    return {
      error: "La cookie 'cookieInformacion' no se encontró en la solicitud.",
      status: 401,
    };
  }

  try {
    const payload = verify(token, JWT_SECRET);
    return { payload, status: 200 };
  } catch {
    return {
      error: "El token JWT es inválido o ha expirado.",
      status: 401,
    };
  }
};

export const GET = async (request) => {
  const auth = verificarCookie(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const interfazRaw = searchParams.get("interfaz");

    if (interfazRaw !== null) {
      const idInterfaz = Number(interfazRaw);
      if (!Number.isInteger(idInterfaz) || idInterfaz <= 0) {
        return NextResponse.json(
          {
            error: "El parámetro 'interfaz' debe ser un número entero válido.",
          },
          { status: 400 },
        );
      }

      const filasFiltradas = await consultar(
        "cms",
        "SELECT id_option, id_interfaz, titulo, contenido FROM options WHERE id_interfaz = ? ORDER BY id_option ASC;",
        [idInterfaz],
      );
      return NextResponse.json(filasFiltradas, { status: 200 });
    }

    const consulta =
      "SELECT id_option, id_interfaz, titulo, contenido FROM options ORDER BY id_option ASC;";
    const filas = await consultar("cms", consulta);

    return NextResponse.json(filas, { status: 200 });
  } catch (error) {
    console.error("Error en GET al listar options:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
};
