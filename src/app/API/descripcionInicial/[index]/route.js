import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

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

const esRolAdministrador = (payload) => {
  const rol = Number(payload?.idRol ?? payload?.id_rol);
  return !Number.isNaN(rol) && rol !== 2 && rol !== 3;
};

const parsearIndex = (rawIndex) => {
  const idOption = Number(rawIndex);
  if (!Number.isInteger(idOption) || idOption <= 0) {
    return null;
  }
  return idOption;
};

export const GET = async (_request, context) => {
  try {
    const { index } = await context.params;
    const idOption = parsearIndex(index);

    if (!idOption) {
      return NextResponse.json(
        { error: "El parámetro 'index' debe ser un número entero válido." },
        { status: 400 },
      );
    }

    const consulta =
      "SELECT id_option, id_interfaz, titulo, contenido FROM options WHERE id_option = ? LIMIT 1;";
    const filas = await consultar(DB_CMS, consulta, [idOption]);

    if (filas.length === 0) {
      return NextResponse.json(
        { error: "No se encontró el registro solicitado." },
        { status: 404 },
      );
    }

    return NextResponse.json(filas[0], { status: 200 });
  } catch (error) {
    console.error("Error en GET /API/descripcionInicial/[index]:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
};

export const PUT = async (request, context) => {
  const auth = verificarCookie(request);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  if (!esRolAdministrador(auth.payload)) {
    return NextResponse.json(
      { error: "No tienes permisos para modificar esta sección." },
      { status: 403 },
    );
  }

  try {
    const { index } = await context.params;
    const idOption = parsearIndex(index);

    if (!idOption) {
      return NextResponse.json(
        { error: "El parámetro 'index' debe ser un número entero válido." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const contenido =
      typeof body === "string"
        ? body
        : (body?.contenido ?? body?.description ?? body?.descriptionA);
    const titulo =
      typeof body === "object" && body !== null ? body?.titulo : undefined;

    if (typeof contenido !== "string") {
      return NextResponse.json(
        { error: "El campo 'contenido' debe ser un texto válido." },
        { status: 400 },
      );
    }

    if (typeof titulo === "string") {
      await consultar(
        DB_CMS,
        "UPDATE options SET titulo = ?, contenido = ? WHERE id_option = ?;",
        [titulo, contenido, idOption],
      );
    } else {
      await consultar(
        DB_CMS,
        "UPDATE options SET contenido = ? WHERE id_option = ?;",
        [contenido, idOption],
      );
    }

    const actualizadas = await consultar(
      DB_CMS,
      "SELECT id_option, id_interfaz, titulo, contenido FROM options WHERE id_option = ? LIMIT 1;",
      [idOption],
    );

    return NextResponse.json(
      { ok: true, data: actualizadas[0] ?? null },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en PUT /API/descripcionInicial/[index]:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
};
