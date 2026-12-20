import { verify } from "jsonwebtoken";
import { NextResponse } from "next/server";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

function extraerMeta(resultado) {
  if (Array.isArray(resultado)) {
    const primero = resultado.find(
      (item) => item && typeof item === "object" && !Array.isArray(item),
    );
    return primero || {};
  }
  return resultado && typeof resultado === "object" ? resultado : {};
}

function parsearId(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

export const DELETE = async (request, context) => {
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

    const idUsuario = payload?.idPersona ?? payload?.id_persona ?? null;
    const rol = Number(payload?.idRol ?? payload?.id_rol);
    const puedeEliminar =
      Boolean(idUsuario) && !Number.isNaN(rol) && rol !== 2 && rol !== 3;

    if (!puedeEliminar) {
      return NextResponse.json(
        { error: "No tienes permiso para eliminar publicaciones." },
        { status: 403 },
      );
    }

    const params = await context.params;
    const idPublicacion = parsearId(params?.idPublicacion);

    if (!idPublicacion) {
      return NextResponse.json(
        { error: "Identificador de publicación inválido." },
        { status: 400 },
      );
    }

    const consultaPublicacion = `
      DELETE FROM publicaciones
      WHERE id_publicacion = ?;
    `;
    const rawResultado = await consultar(DB_CMS, consultaPublicacion, [
      idPublicacion,
    ]);
    const meta = extraerMeta(rawResultado);

    if (typeof meta.affectedRows === "number" && meta.affectedRows === 0) {
      return NextResponse.json(
        { error: "No se encontró la publicación a eliminar." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        eliminado: true,
        id_publicacion: idPublicacion,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en DELETE de publicación:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
