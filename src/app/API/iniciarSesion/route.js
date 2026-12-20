import { consultar } from "@/mysql/base-de-datos.js";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { serialize } from "cookie";
import { compare } from "bcryptjs";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30;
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

export const GET = async () => {
  try {
    const datosUsuario = `
      SELECT id_persona, cedula, correo_electronico, id_rol
      FROM personas;
    `;

    const consultarPais = `
      SELECT DISTINCT
        est.nombre_estado AS estado,
        ciu.nombre_ciudad AS ciudad,
        muni.nombre_municipio AS municipio,
        parr.nombre_parroquia AS parroquia,
        cod.numero_codigo_postal AS codigo_postal
      FROM paises AS pais
      JOIN estados AS est ON est.id_pais = pais.id_pais
      JOIN ciudades AS ciu ON ciu.id_estado = est.id_estado
      JOIN municipios AS muni ON muni.id_ciudad = ciu.id_ciudad
      JOIN parroquias AS parr ON parr.id_municipio = muni.id_municipio
      LEFT JOIN codigos_postales AS cod ON cod.id_parroquia = parr.id_parroquia
      ORDER BY est.nombre_estado ASC, ciu.nombre_ciudad ASC
      LIMIT 23;
    `;

    const [rawPersonas, rawPaises] = await Promise.all([
      consultar(DB_CMS, datosUsuario),
      consultar(DB_CMS, consultarPais),
    ]);

    return NextResponse.json({
      personas: extraerFilas(rawPersonas),
      paises: extraerFilas(rawPaises),
    });
  } catch (error) {
    console.error("Error en GET de inicioSesion:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar la solicitud." },
      { status: 500 },
    );
  }
};

export const POST = async (request) => {
  try {
    const body = await request.json();
    const correo = typeof body?.correo === "string" ? body.correo.trim() : "";
    const clave = typeof body?.clave === "string" ? body.clave : "";

    if (!correo || !clave) {
      return NextResponse.json(
        { error: "Correo y contraseña requeridos." },
        { status: 400 },
      );
    }

    const consultaUsuario = `
      SELECT
        p.id_persona,
        p.nombre,
        p.apellido,
        p.cedula,
        p.id_rol,
        p.correo_electronico,
        p.clave,
        p.fotoPerfil,
        CASE
          WHEN p.id_nacionalidad = 1 THEN 'Venezolano'
          ELSE 'Extranjero'
        END AS nacionalidad,
        CASE
          WHEN p.id_genero = 1 THEN 'Masculino'
          WHEN p.id_genero = 2 THEN 'Femenino'
          ELSE 'No especificado'
        END AS genero,
        dirr.direccion_completa,
        p.fecha_nacimiento,
        p.facebook,
        p.instagram,
        p.tiktok,
        p.x,
        p.sitio_web,
        cod.numero_codigo_postal,
        parr.nombre_parroquia,
        muni.nombre_municipio,
        ciu.nombre_ciudad,
        est.nombre_estado,
        pais.nombre_pais
      FROM personas AS p
      LEFT JOIN direcciones AS dirr ON p.id_direccion = dirr.id_direccion
      LEFT JOIN codigos_postales AS cod ON cod.id_codigo_postal = dirr.id_codigo_postal
      LEFT JOIN parroquias AS parr ON parr.id_parroquia = cod.id_parroquia
      LEFT JOIN municipios AS muni ON muni.id_municipio = parr.id_municipio
      LEFT JOIN ciudades AS ciu ON ciu.id_ciudad = muni.id_ciudad
      LEFT JOIN estados AS est ON est.id_estado = ciu.id_estado
      LEFT JOIN paises AS pais ON est.id_pais = pais.id_pais
      WHERE p.correo_electronico = ?
      LIMIT 1;
    `;

    const rawUsuario = await consultar(DB_CMS, consultaUsuario, [correo]);
    const filas = extraerFilas(rawUsuario);

    if (filas.length === 0) {
      return NextResponse.json(
        { error: "Credenciales inválidas.", verificacionDeClave: false },
        { status: 401 },
      );
    }

    const usuario = filas[0];
    const verificacionDeClave = usuario.clave
      ? await compare(clave, usuario.clave)
      : false;

    if (!verificacionDeClave) {
      return NextResponse.json(
        { error: "Contraseña incorrecta.", verificacionDeClave: false },
        { status: 401 },
      );
    }

    const {
      id_persona,
      nombre = "",
      apellido = "",
      cedula,
      id_rol,
      correo_electronico,
      fotoPerfil,
      nacionalidad,
      genero,
      direccion_completa,
      fecha_nacimiento,
      facebook,
      instagram,
      tiktok,
      x,
      sitio_web,
      numero_codigo_postal,
      nombre_parroquia,
      nombre_municipio,
      nombre_ciudad,
      nombre_estado,
      nombre_pais,
    } = usuario;

    const nombreCompleto = `${nombre} ${apellido}`.trim();
    const partesNombre = nombreCompleto.split(/\s+/).filter(Boolean);
    const nombreDeUsuario =
      partesNombre.length >= 2
        ? `${partesNombre[0]} ${partesNombre[partesNombre.length - 1]}`
        : partesNombre[0] || correo_electronico;

    const fechaFormateada =
      fecha_nacimiento instanceof Date
        ? fecha_nacimiento.toISOString().split("T")[0]
        : fecha_nacimiento
          ? String(fecha_nacimiento).split("T")[0]
          : null;

    const token = jwt.sign(
      {
        idPersona: id_persona,
        nombreDeUsuario,
        nombreCompletoUsuario: nombreCompleto,
        idRol: id_rol,
        correoElectronicoDeUsuario: correo_electronico,
        cedula,
        fotoPerfil: fotoPerfil ?? null,
        nacional: nacionalidad,
        genero,
        direccionCompleta: direccion_completa ?? null,
        fechaNacimiento: fechaFormateada,
        facebook: facebook ?? null,
        instagram: instagram ?? null,
        tiktok: tiktok ?? null,
        x: x ?? null,
        sitioWeb: sitio_web ?? null,
        numeroCodigoPostal: numero_codigo_postal ?? null,
        nombreParroquia: nombre_parroquia ?? null,
        nombreMunicipio: nombre_municipio ?? null,
        nombreCiudad: nombre_ciudad ?? null,
        nombreEstado: nombre_estado ?? null,
        nombrePais: nombre_pais ?? null,
      },
      JWT_SECRET,
      { expiresIn: THIRTY_DAYS_IN_SECONDS },
    );

    const cookieSegura = serialize("cookieInformacion", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: THIRTY_DAYS_IN_SECONDS,
      path: "/",
    });

    const response = NextResponse.json(
      {
        verificacionDeClave: true,
        usuario: {
          idPersona: id_persona,
          nombreDeUsuario,
          nombreCompletoUsuario: nombreCompleto,
          correoElectronico: correo_electronico,
          fotoPerfil: fotoPerfil ?? null,
          idRol: id_rol,
        },
      },
      { status: 200 },
    );

    response.headers.set("Set-Cookie", cookieSegura);
    return response;
  } catch (error) {
    console.error("Error en POST de autenticación:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
