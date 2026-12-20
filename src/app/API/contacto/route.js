import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const extraerMeta = (resultado) => {
  if (Array.isArray(resultado)) {
    const primero = resultado.find(
      (item) => item && typeof item === "object" && !Array.isArray(item),
    );
    return primero || {};
  }
  return resultado && typeof resultado === "object" ? resultado : {};
};

export const GET = async () => {
  try {
    const sql = `
      SELECT id_option, id_interfaz, titulo, contenido
      FROM options
      WHERE id_interfaz = 4
      ORDER BY id_option ASC;
    `;
    const raw = await consultar(DB_CMS, sql);
    const filas = extraerFilas(raw);

    return NextResponse.json(filas, { status: 200 });
  } catch (error) {
    console.error("Error en GET /API/contacto:", error);
    return NextResponse.json(
      {
        error: "Error interno del servidor al obtener información de contacto.",
      },
      { status: 500 },
    );
  }
};

export const PUT = async (request) => {
  try {
    const cookieValue = request.cookies.get("cookieInformacion")?.value;
    if (!cookieValue) {
      return NextResponse.json(
        { error: "No autenticado: falta cookie de sesión." },
        { status: 401 },
      );
    }

    let payload;
    try {
      payload = verify(cookieValue, JWT_SECRET);
    } catch {
      return NextResponse.json(
        { error: "Sesión inválida o expirada." },
        { status: 401 },
      );
    }

    const rol = Number(payload?.idRol ?? payload?.id_rol);
    const puedeEditar =
      Boolean(payload?.idPersona ?? payload?.id_persona) &&
      !Number.isNaN(rol) &&
      rol !== 2 &&
      rol !== 3;

    if (!puedeEditar) {
      return NextResponse.json(
        {
          error:
            "No tienes permiso para actualizar la información de contacto.",
        },
        { status: 403 },
      );
    }

    const body = await request.json();
    const fuente =
      body?.nuevoValor && typeof body.nuevoValor === "object"
        ? body.nuevoValor
        : body;

    const idOption = Number(fuente?.id_option ?? fuente?.idOption);
    const contenido =
      typeof fuente?.contenido === "string"
        ? fuente.contenido
        : typeof fuente?.valor === "string"
          ? fuente.valor
          : null;

    if (!Number.isInteger(idOption) || idOption <= 0 || contenido === null) {
      return NextResponse.json(
        { error: "Datos inválidos: se requieren id_option y contenido." },
        { status: 400 },
      );
    }

    const sqlUpdate = `
      UPDATE options
      SET contenido = ?
      WHERE id_option = ? AND id_interfaz = 4;
    `;
    const rawUpdate = await consultar(DB_CMS, sqlUpdate, [contenido, idOption]);
    const meta = extraerMeta(rawUpdate);

    if (typeof meta.affectedRows === "number" && meta.affectedRows === 0) {
      return NextResponse.json(
        { error: "Registro de contacto no encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { actualizado: true, id_option: idOption, contenido },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en PUT /API/contacto:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al actualizar contacto." },
      { status: 500 },
    );
  }
};
