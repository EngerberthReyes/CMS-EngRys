import { verify } from "jsonwebtoken";
import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

const TIPOS_IMAGEN_PERMITIDOS = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const sanitizarNombreArchivo = (nombreOriginal) => {
  const base = path.basename(String(nombreOriginal || "perfil.jpg"));
  const limpio = base.replace(/[^a-zA-Z0-9._-]/g, "_");
  const sufijo = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  return `${sufijo}-${limpio}`;
};

export const GET = async (request) => {
  try {
    const cookieValue = request.cookies.get("cookieInformacion")?.value;
    if (!cookieValue) {
      return NextResponse.json(
        { error: "No se encontró la cookie de sesión." },
        { status: 401 },
      );
    }

    let sesionUsuario;
    try {
      sesionUsuario = verify(cookieValue, JWT_SECRET);
    } catch {
      return NextResponse.json(
        { error: "Sesión inválida o expirada." },
        { status: 401 },
      );
    }

    return NextResponse.json({ sesionUsuario }, { status: 200 });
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
    const formData = await request.formData();
    const correoRaw = formData.get("correoElectronico");
    const correoElectronico =
      typeof correoRaw === "string" ? correoRaw.trim() : "";

    if (!correoElectronico) {
      return NextResponse.json(
        { error: "El correo electrónico es obligatorio." },
        { status: 400 },
      );
    }

    const consultaUsuario = `
      SELECT p.id_persona, p.nombre, p.apellido
      FROM personas AS p
      WHERE p.correo_electronico = ?
      LIMIT 1;
    `;
    const rawUsuario = await consultar(DB_CMS, consultaUsuario, [
      correoElectronico,
    ]);
    const filasUsuario = extraerFilas(rawUsuario);

    if (filasUsuario.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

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

    if (typeof imagenArchivo.size === "number" && imagenArchivo.size === 0) {
      return NextResponse.json(
        { error: "El archivo de imagen está vacío." },
        { status: 400 },
      );
    }

    if (
      imagenArchivo.type &&
      !TIPOS_IMAGEN_PERMITIDOS.has(imagenArchivo.type)
    ) {
      return NextResponse.json(
        { error: "Formato de imagen no permitido." },
        { status: 400 },
      );
    }

    const carpetaPerfil = path.join(process.cwd(), "public", "FotosdePerfil");
    await fs.mkdir(carpetaPerfil, { recursive: true });

    const nombreSeguro = sanitizarNombreArchivo(imagenArchivo.name);
    const destinoFisico = path.join(carpetaPerfil, nombreSeguro);
    const bytes = await imagenArchivo.arrayBuffer();
    await fs.writeFile(destinoFisico, Buffer.from(bytes));

    const fotoPerfil = path.posix.join("/FotosdePerfil", nombreSeguro);

    const consultaActualizacionPerfil = `
      UPDATE personas
      SET fotoPerfil = ?
      WHERE id_persona = ?;
    `;
    await consultar(DB_CMS, consultaActualizacionPerfil, [
      fotoPerfil,
      filasUsuario[0].id_persona,
    ]);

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
