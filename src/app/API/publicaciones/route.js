import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

// Roles (ajusta los números si tu tabla `roles` es distinta)
const ROL_USUARIO_NORMAL = 2; // puede publicar
const ROL_SIN_PERMISO = 3; // no puede publicar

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
      console.error("Error al emitir evento WebSocket de publicaciones:", err);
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

  // Pueden publicar: administradores (rol 1 u otros) y usuarios normales (rol 2).
  // No pueden: el rol 3 o una sesión sin rol válido.
  const puedeEscribir =
    Boolean(idUsuario) && !Number.isNaN(rol) && rol !== ROL_SIN_PERMISO;

  if (!puedeEscribir) {
    return {
      errorResponse: NextResponse.json(
        { error: "No tienes permiso para gestionar publicaciones." },
        { status: 403 },
      ),
    };
  }

  return {
    payload,
    idUsuario,
    rol,
    esUsuarioNormal: rol === ROL_USUARIO_NORMAL,
  };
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
  // Si llega un objeto File en FormData, no se guarda el objeto directo sin ruta/URL
  if (typeof valor === "object" && typeof valor.name === "string") {
    return null;
  }
  return null;
};

const leerDatosPublicacion = async (request) => {
  const contentType = request.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const descripcionRaw =
      formData.get("descripcion_publicacion") ??
      formData.get("contenido") ??
      formData.get("descripcion") ??
      formData.get("titulo");

    const fechaRaw = formData.get("fecha");
    const enlaceRaw = formData.get("enlace");
    const imagenRaw = formData.get("imagen") ?? formData.get("url_imagen");
    const urlVideoRaw = formData.get("urlVideo") ?? formData.get("url_video");
    const videoRaw = formData.get("video");

    return {
      descripcionPublicacion: limpiarTexto(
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
    body?.descripcion_publicacion ??
    body?.contenido ??
    body?.descripcion ??
    body?.titulo;

  return {
    descripcionPublicacion: limpiarTexto(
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
        p.id_publicacion,
        p.id_persona,
        p.descripcion_publicacion,
        p.fecha,
        p.enlace,
        p.imagen,
        p.urlVideo,
        p.video,
        pe.nombre,
        pe.apellido,
        pe.fotoPerfil AS fotoPerfil
      FROM publicaciones p
      LEFT JOIN personas pe ON p.id_persona = pe.id_persona
      ORDER BY p.id_publicacion DESC;
    `;
    const rawResultado = await consultar(DB_CMS, sql);
    const filas = extraerFilas(rawResultado);

    return NextResponse.json(filas, { status: 200 });
  } catch (error) {
    console.error("Error en GET de publicaciones:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al obtener publicaciones." },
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

    const { descripcionPublicacion, fecha, enlace, imagen, urlVideo, video } =
      await leerDatosPublicacion(request);

    const tieneMedia = Boolean(imagen || urlVideo || video || enlace);
    if (!descripcionPublicacion && !tieneMedia) {
      return NextResponse.json(
        {
          error:
            "Debes escribir una descripción o adjuntar una imagen, video o enlace.",
        },
        { status: 400 },
      );
    }

    const descripcionFinal = descripcionPublicacion ?? "";
    const fechaFinal = fecha || new Date().toISOString().slice(0, 10);

    const sqlInsert = `
      INSERT INTO publicaciones (
        id_persona,
        descripcion_publicacion,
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
    const idPublicacion = extraerInsertId(rawInsert);

    const filasAutor = extraerFilas(
      await consultar(
        DB_CMS,
        "SELECT nombre, apellido, fotoPerfil FROM personas WHERE id_persona = ? LIMIT 1;",
        [idUsuario],
      ),
    );
    const autor = filasAutor[0] || {};

    const publicacionCreada = {
      id_publicacion: idPublicacion,
      id_persona: idUsuario,
      descripcion_publicacion: descripcionFinal,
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
      type: "publicacion_creada",
      id_publicacion: idPublicacion,
      publicacion: publicacionCreada,
    });

    return NextResponse.json(
      {
        creado: true,
        ...publicacionCreada,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error en POST de publicaciones:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al crear la publicación." },
      { status: 500 },
    );
  }
};
