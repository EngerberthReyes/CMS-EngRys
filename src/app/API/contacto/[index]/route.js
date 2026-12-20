import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";
const INTERFAZ_CONTACTO = 4;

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

const parsearId = (valor) => {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

export const GET = async (_request, context) => {
  try {
    const { index } = await context.params;
    const idOption = parsearId(index);

    if (!idOption) {
      return NextResponse.json(
        { error: "Identificador inválido." },
        { status: 400 },
      );
    }

    const consultaOption = `
      SELECT opt.id_option, opt.id_interfaz, opt.titulo, opt.contenido
      FROM options AS opt
      WHERE opt.id_option = ? AND opt.id_interfaz = ?
      LIMIT 1;
    `;
    const rawResultado = await consultar(DB_CMS, consultaOption, [
      idOption,
      INTERFAZ_CONTACTO,
    ]);
    const filas = extraerFilas(rawResultado);

    if (filas.length === 0) {
      return NextResponse.json(
        { error: "Registro de contacto no encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(filas, { status: 200 });
  } catch (error) {
    console.error("Error en GET de contacto por ID:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};

export const PUT = async (request, context) => {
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
    const puedeEditar =
      Boolean(idUsuario) && !Number.isNaN(rol) && rol !== 2 && rol !== 3;

    if (!puedeEditar) {
      return NextResponse.json(
        { error: "No tienes permiso para modificar este contacto." },
        { status: 403 },
      );
    }

    const { index } = await context.params;
    const idOption = parsearId(index);

    if (!idOption) {
      return NextResponse.json(
        { error: "Identificador inválido." },
        { status: 400 },
      );
    }

    const body = await request.json();
    const fuente =
      body?.nuevoValor && typeof body.nuevoValor === "object"
        ? body.nuevoValor
        : body;

    const { description, descriptionA, contenido, valor } = fuente ?? {};
    const valorEntrada =
      typeof description === "string"
        ? description
        : typeof descriptionA === "string"
          ? descriptionA
          : typeof contenido === "string"
            ? contenido
            : typeof valor === "string"
              ? valor
              : null;

    if (valorEntrada === null) {
      return NextResponse.json(
        {
          error:
            "Falta el contenido a actualizar (description, descriptionA o contenido).",
        },
        { status: 400 },
      );
    }

    const consultaActualizacion = `
      UPDATE options AS opt
      SET opt.contenido = ?
      WHERE opt.id_option = ? AND opt.id_interfaz = ?;
    `;
    const rawResultado = await consultar(DB_CMS, consultaActualizacion, [
      valorEntrada,
      idOption,
      INTERFAZ_CONTACTO,
    ]);
    const meta = extraerMeta(rawResultado);

    if (typeof meta.affectedRows === "number" && meta.affectedRows === 0) {
      return NextResponse.json(
        { error: "No se encontró el registro de contacto a actualizar." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        id_option: idOption,
        contenido: valorEntrada,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en PUT de contacto por ID:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
