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

const primerPalabra = (texto = "") => {
  if (typeof texto !== "string") return "";
  return texto.trim().split(/\s+/).filter(Boolean)[0] || "";
};

const construirNombreCompleto = (fila, payloadPrevio = {}) => {
  const nombre = fila?.nombre ?? payloadPrevio?.nombre ?? "";
  const apellido = fila?.apellido ?? payloadPrevio?.apellido ?? "";
  const combinado = `${nombre} ${apellido}`.trim();

  if (combinado) {
    return combinado;
  }

  const previo =
    payloadPrevio?.nombreCompletoUsuario ??
    payloadPrevio?.nombre_completo ??
    "";
  return typeof previo === "string" ? previo.trim() : "";
};

const formatearNombreCorto = (fila, payloadPrevio = {}) => {
  const pNombre = primerPalabra(fila?.nombre ?? payloadPrevio?.nombre ?? "");
  const pApellido = primerPalabra(
    fila?.apellido ?? payloadPrevio?.apellido ?? "",
  );
  if (pNombre || pApellido) {
    return `${pNombre} ${pApellido}`.trim();
  }

  const completo = construirNombreCompleto(fila, payloadPrevio);
  const partes = completo.split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "";
  if (partes.length === 1) return partes[0];
  if (partes.length >= 4) return `${partes[0]} ${partes[2]}`;
  return `${partes[0]} ${partes[1]}`;
};

const mapearNacionalidad = (idNacionalidad, fallback) => {
  if (idNacionalidad === 1) return "Venezolano";
  if (idNacionalidad === 2) return "Extranjero";
  return fallback ?? null;
};

const mapearGenero = (idGenero, fallback) => {
  if (idGenero === 1) return "Masculino";
  if (idGenero === 2) return "Femenino";
  return fallback ?? null;
};

const refrescarSesion = async (request) => {
  const cookieValue = request.cookies.get("cookieInformacion")?.value;
  if (!cookieValue) {
    return {
      error: NextResponse.json(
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
      error: NextResponse.json(
        { error: "Sesión inválida o expirada." },
        { status: 401 },
      ),
    };
  }

  const idToken = payload?.idPersona ?? payload?.id_persona ?? null;
  if (!idToken) {
    return {
      error: NextResponse.json(
        { error: "Token sin identificador de usuario." },
        { status: 401 },
      ),
    };
  }

  const consultaPerfil = `
    SELECT
      p.id_persona,
      p.id_genero,
      p.id_rol,
      p.id_nacionalidad,
      p.id_direccion,
      p.nombre,
      p.apellido,
      p.cedula,
      p.fotoPerfil,
      DATE_FORMAT(p.fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento,
      p.correo_electronico,
      p.facebook,
      p.instagram,
      p.x,
      p.tiktok,
      p.sitio_web,
      p.url_imagen_pagina,
      d.direccion_completa,
      cp.numero_codigo_postal,
      pa.nombre_parroquia,
      mu.nombre_municipio,
      ci.nombre_ciudad,
      es.nombre_estado,
      pi.nombre_pais
    FROM personas AS p
    LEFT JOIN direcciones AS d ON p.id_direccion = d.id_direccion
    LEFT JOIN codigos_postales AS cp ON d.id_codigo_postal = cp.id_codigo_postal
    LEFT JOIN parroquias AS pa ON cp.id_parroquia = pa.id_parroquia
    LEFT JOIN municipios AS mu ON pa.id_municipio = mu.id_municipio
    LEFT JOIN ciudades AS ci ON mu.id_ciudad = ci.id_ciudad
    LEFT JOIN estados AS es ON ci.id_estado = es.id_estado
    LEFT JOIN paises AS pi ON es.id_pais = pi.id_pais
    WHERE p.id_persona = ?
    LIMIT 1;
  `;

  const rawPerfil = await consultar(DB_CMS, consultaPerfil, [idToken]);
  const filas = extraerFilas(rawPerfil);

  if (filas.length === 0) {
    return {
      error: NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      ),
    };
  }

  const perfilActual = filas[0];
  const { iat: _iat, exp: _exp, ...datosLimpios } = payload;
  const nombreCompletoUsuario = construirNombreCompleto(
    perfilActual,
    datosLimpios,
  );
  const nombreCorto = formatearNombreCorto(perfilActual, datosLimpios);

  const payloadActualizado = {
    ...datosLimpios,
    idPersona: perfilActual.id_persona ?? datosLimpios.idPersona,
    id_persona: perfilActual.id_persona ?? datosLimpios.id_persona,
    idRol: perfilActual.id_rol ?? datosLimpios.idRol,
    id_rol: perfilActual.id_rol ?? datosLimpios.id_rol,
    nombre: perfilActual.nombre ?? datosLimpios.nombre ?? "",
    apellido: perfilActual.apellido ?? datosLimpios.apellido ?? "",
    nombreCompletoUsuario,
    nombreCorto,
    cedula: perfilActual.cedula ?? datosLimpios.cedula ?? "",
    nacional: mapearNacionalidad(
      perfilActual.id_nacionalidad,
      datosLimpios.nacional,
    ),
    genero: mapearGenero(perfilActual.id_genero, datosLimpios.genero),
    correoElectronicoDeUsuario:
      perfilActual.correo_electronico ??
      datosLimpios.correoElectronicoDeUsuario ??
      "",
    correo_electronico:
      perfilActual.correo_electronico ?? datosLimpios.correo_electronico ?? "",
    fotoPerfil: perfilActual.fotoPerfil ?? datosLimpios.fotoPerfil ?? null,
    fechaNacimiento:
      perfilActual.fecha_nacimiento ?? datosLimpios.fechaNacimiento ?? "",
    direccionCompleta:
      perfilActual.direccion_completa ?? datosLimpios.direccionCompleta ?? "",
    numeroCodigoPostal:
      perfilActual.numero_codigo_postal ??
      datosLimpios.numeroCodigoPostal ??
      "",
    nombreParroquia:
      perfilActual.nombre_parroquia ?? datosLimpios.nombreParroquia ?? "",
    nombreMunicipio:
      perfilActual.nombre_municipio ?? datosLimpios.nombreMunicipio ?? "",
    nombreCiudad: perfilActual.nombre_ciudad ?? datosLimpios.nombreCiudad ?? "",
    nombreEstado: perfilActual.nombre_estado ?? datosLimpios.nombreEstado ?? "",
    nombrePais: perfilActual.nombre_pais ?? datosLimpios.nombrePais ?? "",
    sitioWeb: perfilActual.sitio_web ?? datosLimpios.sitioWeb ?? "",
    facebook: perfilActual.facebook ?? datosLimpios.facebook ?? "",
    instagram: perfilActual.instagram ?? datosLimpios.instagram ?? "",
    x: perfilActual.x ?? datosLimpios.x ?? "",
    tiktok: perfilActual.tiktok ?? datosLimpios.tiktok ?? "",
  };

  const nuevoToken = sign(payloadActualizado, JWT_SECRET, {
    expiresIn: THIRTY_DAYS_IN_SECONDS,
  });

  const response = NextResponse.json(
    {
      ...payloadActualizado,
      sesionUsuario: payloadActualizado,
    },
    { status: 200 },
  );

  response.cookies.set("cookieInformacion", nuevoToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: THIRTY_DAYS_IN_SECONDS,
    path: "/",
  });

  return { response };
};

export const GET = async (request) => {
  try {
    const { error, response } = await refrescarSesion(request);
    if (error) return error;
    return response;
  } catch (err) {
    console.error("Error al refrescar la sesión con JWT:", err);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};

export const POST = async (request) => {
  try {
    const { error, response } = await refrescarSesion(request);
    if (error) return error;
    return response;
  } catch (err) {
    console.error("Error en POST de cookiesActualizar:", err);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
