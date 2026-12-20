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
  if (
    Array.isArray(resultado) &&
    resultado[0] &&
    !Array.isArray(resultado[0])
  ) {
    return resultado[0];
  }
  return resultado && typeof resultado === "object" ? resultado : {};
};

const emitirEventoWs = (payload) => {
  if (typeof globalThis.__cmsWsBroadcast === "function") {
    try {
      globalThis.__cmsWsBroadcast(payload);
    } catch (err) {
      console.error("Error al emitir evento WebSocket noticia_eliminada:", err);
    }
  }
};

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
    if (!idUsuario) {
      return NextResponse.json(
        { error: "Token sin identificador de usuario." },
        { status: 401 },
      );
    }

    const params = await context.params;
    const rawId = params?.idNoticia ?? params?.id;
    const id = Number(rawId);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Identificador de noticia inválido." },
        { status: 400 },
      );
    }

    const consultaExistencia = `
      SELECT id_noticia, id_persona
      FROM noticias
      WHERE id_noticia = ?
      LIMIT 1;
    `;
    const rawNoticia = await consultar(DB_CMS, consultaExistencia, [id]);
    const filasNoticia = extraerFilas(rawNoticia);

    if (filasNoticia.length === 0) {
      return NextResponse.json(
        { error: "La noticia no existe." },
        { status: 404 },
      );
    }

    const noticia = filasNoticia[0];
    const esAutor = Number(noticia.id_persona) === Number(idUsuario);
    const esAdmin = Number(payload.idRol ?? payload.id_rol) === 1;

    if (!esAutor && !esAdmin) {
      return NextResponse.json(
        { error: "No tienes permiso para eliminar esta noticia." },
        { status: 403 },
      );
    }

    const consultaEliminar = `
      DELETE FROM noticias
      WHERE id_noticia = ?;
    `;
    const rawResultado = await consultar(DB_CMS, consultaEliminar, [id]);
    const meta = extraerMeta(rawResultado);

    if (typeof meta.affectedRows === "number" && meta.affectedRows === 0) {
      return NextResponse.json(
        { error: "No se pudo eliminar la noticia." },
        { status: 404 },
      );
    }

    emitirEventoWs({
      type: "noticia_eliminada",
      id_noticia: id,
    });

    return NextResponse.json(
      {
        eliminado: true,
        idNoticia: id,
        id_noticia: id,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en DELETE de noticia:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
