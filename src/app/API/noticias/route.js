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

const extraerInsertId = (resultado) => {
  if (resultado && typeof resultado === "object" && "insertId" in resultado) {
    return resultado.insertId;
  }
  if (Array.isArray(resultado)) {
    const primero = resultado.find(
      (item) => item && typeof item === "object" && "insertId" in item,
    );
    if (primero) return primero.insertId;
  }
  return null;
};

const emitirEventoWs = (payload) => {
  if (typeof globalThis.__cmsWsBroadcast === "function") {
    try {
      globalThis.__cmsWsBroadcast(payload);
    } catch (err) {
      console.error("Error al emitir evento WebSocket de noticias:", err);
    }
  }
};

const verificarPermisoEscritura = (request) => {
  const cookieValue = request.cookies.get("cookieInformacion")?.value;
  if (!cookieValue) {
    return {
      errorResponse: NextResponse.json(
        { error: "No autenticado: falta cookie de sesión." },
        { status: 401 },
      ),
    };
  }

  let payload;
  try {
    payload = verify(cookieValue, JWT_SECRET);
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Sesión inválida o expirada." },
        { status: 401 },
      ),
    };
  }

  const idUsuario = payload?.idPersona ?? payload?.id_persona ?? null;
  const rol = Number(payload?.idRol ?? payload?.id_rol);
  const puedeEscribir =
    Boolean(idUsuario) && !Number.isNaN(rol) && rol !== 2 && rol !== 3;

  if (!puedeEscribir) {
    return {
      errorResponse: NextResponse.json(
        { error: "No tienes permiso para gestionar noticias." },
        { status: 403 },
      ),
    };
  }

  return { payload, idUsuario };
};

const limpiarTexto = (valor) => {
  if (typeof valor !== "string") return null;
  const trimmed = valor.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const extraerRutaMedia = (valor) => {
  if (!valor) return null;
  if (typeof valor === "string") {
    return limpiarTexto(valor);
  }
  if (typeof valor === "object" && typeof valor.name === "string") {
    return null;
  }
  return null;
};

const leerDatosNoticia = async (request) => {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const descripcionRaw =
      formData.get("descripcion_noticia") ??
      formData.get("contenido") ??
      formData.get("descripcion") ??
      formData.get("titulo");

    const fechaRaw = formData.get("fecha");
    const enlaceRaw = formData.get("enlace");
    const imagenRaw = formData.get("imagen") ?? formData.get("url_imagen");
    const urlVideoRaw = formData.get("urlVideo") ?? formData.get("url_video");
    const videoRaw = formData.get("video");

    return {
      descripcionNoticia: limpiarTexto(
        typeof descripcionRaw === "string" ? descripcionRaw : "",
      ),
      fecha: limpiarTexto(typeof fechaRaw === "string" ? fechaRaw : ""),
      enlace: limpiarTexto(typeof enlaceRaw === "string" ? enlaceRaw : ""),
      imagen: extraerRutaMedia(imagenRaw),
      urlVideo: extraerRutaMedia(urlVideoRaw),
      video: extraerRutaMedia(videoRaw),
    };
  }

  const body = await request.json();
  const descripcionRaw =
    body?.descripcion_noticia ??
    body?.contenido ??
    body?.descripcion ??
    body?.titulo;

  return {
    descripcionNoticia: limpiarTexto(
      typeof descripcionRaw === "string" ? descripcionRaw : "",
    ),
    fecha: limpiarTexto(typeof body?.fecha === "string" ? body.fecha : ""),
    enlace: limpiarTexto(typeof body?.enlace === "string" ? body.enlace : ""),
    imagen: extraerRutaMedia(body?.imagen ?? body?.url_imagen),
    urlVideo: extraerRutaMedia(body?.urlVideo ?? body?.url_video),
    video: extraerRutaMedia(body?.video),
  };
};

export const GET = async () => {
  try {
    const sql = `
      SELECT
        n.id_noticia,
        n.id_persona,
        n.descripcion_noticia,
        n.fecha,
        n.enlace,
        n.imagen,
        n.urlVideo,
        n.video,
        pe.nombre,
        pe.apellido,
        pe.fotoPerfil AS fotoPerfil
      FROM noticias n
      LEFT JOIN personas pe ON n.id_persona = pe.id_persona
      ORDER BY n.id_noticia DESC;
    `;
    const rawResultado = await consultar(DB_CMS, sql);
    const filas = extraerFilas(rawResultado);

    return NextResponse.json(filas, { status: 200 });
  } catch (error) {
    console.error("Error en GET de noticias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al obtener noticias." },
      { status: 500 },
    );
  }
};

export const POST = async (request) => {
  try {
    const { idUsuario, errorResponse } = verificarPermisoEscritura(request);
    if (errorResponse) {
      return errorResponse;
    }

    const { descripcionNoticia, fecha, enlace, imagen, urlVideo, video } =
      await leerDatosNoticia(request);

    const tieneMedia = Boolean(imagen || urlVideo || video || enlace);
    if (!descripcionNoticia && !tieneMedia) {
      return NextResponse.json(
        {
          error:
            "Debes escribir una descripción o adjuntar una imagen, video o enlace.",
        },
        { status: 400 },
      );
    }

    const descripcionFinal = descripcionNoticia ?? "";
    const fechaFinal = fecha || new Date().toISOString().slice(0, 10);

    const sqlInsert = `
      INSERT INTO noticias (
        id_persona,
        descripcion_noticia,
        fecha,
        enlace,
        imagen,
        urlVideo,
        video
      )
      VALUES (?, ?, ?, ?, ?, ?, ?);
    `;

    const rawInsert = await consultar(DB_CMS, sqlInsert, [
      idUsuario,
      descripcionFinal,
      fechaFinal,
      enlace,
      imagen,
      urlVideo,
      video,
    ]);
    const idNoticia = extraerInsertId(rawInsert);

    const filasAutor = extraerFilas(
      await consultar(
        DB_CMS,
        "SELECT nombre, apellido, fotoPerfil FROM personas WHERE id_persona = ? LIMIT 1;",
        [idUsuario],
      ),
    );
    const autor = filasAutor[0] || {};

    const noticiaCreada = {
      id_noticia: idNoticia,
      id_persona: idUsuario,
      descripcion_noticia: descripcionFinal,
      fecha: fechaFinal,
      enlace,
      imagen,
      urlVideo,
      video,
      nombre: autor.nombre ?? null,
      apellido: autor.apellido ?? null,
      fotoPerfil: autor.fotoPerfil ?? null,
    };

    emitirEventoWs({
      type: "noticia_creada",
      id_noticia: idNoticia,
      noticia: noticiaCreada,
    });

    return NextResponse.json(
      {
        creado: true,
        ...noticiaCreada,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error en POST de noticias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al crear la noticia." },
      { status: 500 },
    );
  }
};
