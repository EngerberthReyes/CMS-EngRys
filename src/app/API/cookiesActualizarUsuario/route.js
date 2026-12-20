import { verify } from "jsonwebtoken";
import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";
const TAMANO_MAXIMO_BYTES = 5 * 1024 * 1024;
const CARPETA_SUBIDAS = path.join(process.cwd(), "public", "FotosdePerfil");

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

const detectarImagen = (buffer) => {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "jpg";
  }
  if (
    buffer.length >= 8 &&
    buffer
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "png";
  }
  if (
    buffer.length >= 6 &&
    buffer.subarray(0, 4).toString("ascii") === "GIF8"
  ) {
    return "gif";
  }
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  return null;
};

const obtenerSesion = (request) => {
  const token = request.cookies.get("cookieInformacion")?.value;
  if (!token) {
    return {
      error: NextResponse.json(
        { error: "No se encontró la cookie de sesión." },
        { status: 401 },
      ),
    };
  }

  try {
    return { sesion: verify(token, JWT_SECRET) };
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
    const { error, sesion } = obtenerSesion(request);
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
    const { error, sesion } = obtenerSesion(request);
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
    const archivo = formData.get("archivo");

    if (!archivo || typeof archivo.arrayBuffer !== "function") {
      return NextResponse.json(
        { error: "Archivo de imagen no válido o ausente." },
        { status: 400 },
      );
    }

    if (archivo.size === 0) {
      return NextResponse.json(
        { error: "El archivo de imagen está vacío." },
        { status: 400 },
      );
    }

    if (archivo.size > TAMANO_MAXIMO_BYTES) {
      return NextResponse.json(
        { error: "La imagen no puede pesar más de 5 MB." },
        { status: 413 },
      );
    }

    const buffer = Buffer.from(await archivo.arrayBuffer());
    const extension = detectarImagen(buffer);

    if (!extension) {
      return NextResponse.json(
        { error: "Formato de imagen no permitido (usa JPG, PNG, WEBP o GIF)." },
        { status: 400 },
      );
    }

    await mkdir(CARPETA_SUBIDAS, { recursive: true });

    const nombreArchivo = `${idPersona}-${Date.now()}-${crypto
      .randomBytes(4)
      .toString("hex")}.${extension}`;

    await writeFile(path.join(CARPETA_SUBIDAS, nombreArchivo), buffer);

    const fotoPerfil = `/FotosdePerfil/${nombreArchivo}`;

    await consultar(
      DB_CMS,
      "UPDATE personas SET fotoPerfil = ? WHERE id_persona = ?;",
      [fotoPerfil, idPersona],
    );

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
