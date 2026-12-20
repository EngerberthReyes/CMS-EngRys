import { stringifyCookie } from "cookie";
import { sign, verify } from "jsonwebtoken";
import { NextResponse } from "next/server";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";
const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30;

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const obtenerCookieYPayload = (request) => {
  const cookieValue = request.cookies.get("cookieInformacion")?.value;
  if (!cookieValue) {
    return {
      errorResponse: NextResponse.json(
        { error: "No autenticado: falta cookie de sesión." },
        { status: 401 },
      ),
    };
  }

  try {
    const payload = verify(cookieValue, JWT_SECRET);
    return { payload };
  } catch {
    return {
      errorResponse: NextResponse.json(
        { error: "Sesión inválida o expirada." },
        { status: 401 },
      ),
    };
  }
};

export const GET = async (request) => {
  try {
    const { payload, errorResponse } = obtenerCookieYPayload(request);
    if (errorResponse) {
      return errorResponse;
    }

    const idPersona = payload?.idPersona ?? payload?.id_persona ?? null;
    if (!idPersona) {
      return NextResponse.json(
        { error: "Token sin identificador de usuario." },
        { status: 401 },
      );
    }

    const consultaDescripcion = `
      SELECT p.descripcion_personal
      FROM personas AS p
      WHERE p.id_persona = ?
      LIMIT 1;
    `;
    const rawDescripcion = await consultar(DB_CMS, consultaDescripcion, [
      idPersona,
    ]);
    const filas = extraerFilas(rawDescripcion);

    if (filas.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    return NextResponse.json(filas[0], { status: 200 });
  } catch (error) {
    console.error("Error en GET de descripción personal:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};

export const PUT = async (request) => {
  try {
    const { payload, errorResponse } = obtenerCookieYPayload(request);
    if (errorResponse) {
      return errorResponse;
    }

    const correo =
      payload?.correoElectronicoDeUsuario ??
      payload?.correo_electronico ??
      null;
    const idToken = payload?.idPersona ?? payload?.id_persona ?? null;

    if (!correo && !idToken) {
      return NextResponse.json(
        { error: "Token sin datos de identificación de usuario." },
        { status: 401 },
      );
    }

    const body = await request.json();
    const nuevaDescripcion =
      typeof body?.descripcionPerfilModificacion === "string"
        ? body.descripcionPerfilModificacion
        : typeof body?.descripcion_personal === "string"
          ? body.descripcion_personal
          : null;

    if (nuevaDescripcion === null) {
      return NextResponse.json(
        { error: "Falta el campo descripcionPerfilModificacion." },
        { status: 400 },
      );
    }

    const consultaUsuario = correo
      ? `SELECT id_persona, correo_electronico FROM personas WHERE correo_electronico = ? LIMIT 1;`
      : `SELECT id_persona, correo_electronico FROM personas WHERE id_persona = ? LIMIT 1;`;

    const rawUsuario = await consultar(DB_CMS, consultaUsuario, [
      correo || idToken,
    ]);
    const filasUsuario = extraerFilas(rawUsuario);

    if (filasUsuario.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    const usuarioBd = filasUsuario[0];

    const consultaActualizacion = `
      UPDATE personas
      SET descripcion_personal = ?
      WHERE id_persona = ?;
    `;
    await consultar(DB_CMS, consultaActualizacion, [
      nuevaDescripcion,
      usuarioBd.id_persona,
    ]);

    const { iat: _iat, exp: _exp, ...tokenLimpio } = payload;
    const payloadActualizado = {
      ...tokenLimpio,
      idPersona: usuarioBd.id_persona,
      descripcionPerfil: nuevaDescripcion,
      descripcion_personal: nuevaDescripcion,
    };

    const nuevoToken = sign(payloadActualizado, JWT_SECRET, {
      expiresIn: THIRTY_DAYS_IN_SECONDS,
    });

    const nuevaCookie = stringifyCookie("cookieInformacion", nuevoToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: THIRTY_DAYS_IN_SECONDS,
      path: "/",
    });

    const response = NextResponse.json(nuevaDescripcion, { status: 200 });
    response.headers.set("Set-Cookie", nuevaCookie);
    return response;
  } catch (error) {
    console.error("Error en PUT de descripción personal:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
