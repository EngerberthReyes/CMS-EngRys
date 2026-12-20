import { verify } from "jsonwebtoken";
import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";
const TAMANO_MAXIMO_BYTES = 5 * 1024 * 1024; // 5 MB

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const emitirEventoWs = (payload) => {
  if (typeof globalThis.__cmsWsBroadcast === "function") {
    try {
      globalThis.__cmsWsBroadcast(payload);
    } catch (err) {
      console.error("Error al emitir evento WebSocket de perfil:", err);
    }
  }
};

// Detecta el tipo real mirando los primeros bytes del archivo (no confía en
// el nombre ni en el tipo que declara el navegador).
const detectarImagen = (bytes) => {
  const b = Buffer.from(bytes);
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return "jpg";
  }
  if (
    b.length >= 8 &&
    b
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (b.length >= 6 && b.subarray(0, 4).toString("ascii") === "GIF8") {
    return "gif";
  }
  if (
    b.length >= 12 &&
    b.subarray(0, 4).toString("ascii") === "RIFF" &&
    b.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
};

const leerSesion = (request) => {
  const cookieValue = request.cookies.get("cookieInformacion")?.value;
  if (!cookieValue) {
    return {
      error: NextResponse.json(
        { error: "No se encontró la cookie de sesión." },
        { status: 401 },
      ),
    };
  }
  try {
    return { sesion: verify(cookieValue, JWT_SECRET) };
  } catch {
    return {
      error: NextResponse.json(
        { error: "Sesión inválida o expirada." },
        { status: 401 },
      ),
    };
  }
};

export const GET = async (request) => {
  try {
    const { error, sesion } = leerSesion(request);
    if (error) return error;
    return NextResponse.json({ sesionUsuario: sesion }, { status: 200 });
  } catch (error) {
    console.error("Error al leer sesión JWT:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};

export const PUT = async (request) => {
  try {
    // SEGURIDAD: la foto se cambia SIEMPRE al usuario de la sesión. Antes se
    // usaba el correo que mandaba el navegador, así que cualquiera podía
    // cambiar la foto de otra persona.
    const { error, sesion } = leerSesion(request);
    if (error) return error;

    const idToken = sesion?.idPersona ?? sesion?.id_persona ?? null;
    if (!idToken) {
      return NextResponse.json(
        { error: "Token sin identificador de usuario." },
        { status: 401 },
      );
    }

    const filasUsuario = extraerFilas(
      await consultar(
        DB_CMS,
        "SELECT id_persona, correo_electronico FROM personas WHERE id_persona = ? LIMIT 1;",
        [idToken],
      ),
    );
    if (filasUsuario.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }
    const { id_persona: idPersona, correo_electronico: correoElectronico } =
      filasUsuario[0];

    const formData = await request.formData();
    const imagenArchivo = formData.get("archivo");
    if (
      !imagenArchivo ||
      typeof imagenArchivo !== "object" ||
      typeof imagenArchivo.arrayBuffer !== "function"
    ) {
      return NextResponse.json(
        { error: "Archivo de imagen no válido o ausente." },
        { status: 400 },
      );
    }

    if (!imagenArchivo.size) {
      return NextResponse.json(
        { error: "El archivo de imagen está vacío." },
        { status: 400 },
      );
    }
    if (imagenArchivo.size > TAMANO_MAXIMO_BYTES) {
      return NextResponse.json(
        { error: "La imagen no puede pesar más de 5 MB." },
        { status: 413 },
      );
    }

    const bytes = await imagenArchivo.arrayBuffer();
    const extension = detectarImagen(bytes);
    if (!extension) {
      return NextResponse.json(
        { error: "Formato de imagen no permitido (usa JPG, PNG, WEBP o GIF)." },
        { status: 400 },
      );
    }

    const carpetaPerfil = path.join(process.cwd(), "public", "FotosdePerfil");
    await fs.mkdir(carpetaPerfil, { recursive: true });

    // Nombre generado por el servidor: no depende de lo que mande el cliente
    const nombreSeguro = `${idPersona}-${Date.now()}-${crypto
      .randomBytes(4)
      .toString("hex")}.${extension}`;
    await fs.writeFile(
      path.join(carpetaPerfil, nombreSeguro),
      Buffer.from(bytes),
    );

    const fotoPerfil = path.posix.join("/FotosdePerfil", nombreSeguro);

    await consultar(
      DB_CMS,
      "UPDATE personas SET fotoPerfil = ? WHERE id_persona = ?;",
      [fotoPerfil, idPersona],
    );

    // Avisa a todas las pantallas abiertas (noticias, publicaciones, etc.)
    emitirEventoWs({
      type: "foto_perfil_actualizada",
      id_persona: idPersona,
      fotoPerfil,
    });

    return NextResponse.json(
      { fotoPerfil, correoElectronico },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error al guardar foto de perfil:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al actualizar la foto de perfil." },
      { status: 500 },
    );
  }
};
