import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { consultar } from "@/mysql/base-de-datos";

const DB_CMS = process.env.DB_CMS_NAME || "cms";
const DB_WORLD = process.env.DB_WORLD_NAME || "world";
const DB_VENEZUELA = process.env.DB_VENEZUELA_NAME || "venezuela";

function extraerFilas(resultado) {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
}

function extraerInsertId(resultado) {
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
}

function limpiarTexto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

function limpiarDireccion(valor) {
  if (typeof valor !== "string") return "";
  return valor
    .replace(/[<>;():{}'"=]/g, "")
    .replace(/[^\w\sáéíóúÁÉÍÓÚñÑ.,#-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function obtenerOInsertarPais(nombrePais) {
  const limpio = limpiarTexto(nombrePais) || "Venezuela";
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_pais FROM paises WHERE LOWER(nombre_pais) = LOWER(?) LIMIT 1;",
      [limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_pais;

  const res = await consultar(
    DB_CMS,
    "INSERT INTO paises (nombre_pais) VALUES (?);",
    [limpio],
  );
  return extraerInsertId(res);
}

async function obtenerOInsertarEstado(idPais, nombreEstado) {
  const limpio = limpiarTexto(nombreEstado);
  if (!idPais || !limpio) return null;

  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_estado FROM estados WHERE id_pais = ? AND LOWER(nombre_estado) = LOWER(?) LIMIT 1;",
      [idPais, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_estado;

  const res = await consultar(
    DB_CMS,
    "INSERT INTO estados (id_pais, nombre_estado) VALUES (?, ?);",
    [idPais, limpio],
  );
  return extraerInsertId(res);
}

async function obtenerOInsertarCiudad(idEstado, nombreCiudad) {
  const limpio = limpiarTexto(nombreCiudad);
  if (!idEstado || !limpio) return null;

  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_ciudad FROM ciudades WHERE id_estado = ? AND LOWER(nombre_ciudad) = LOWER(?) LIMIT 1;",
      [idEstado, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_ciudad;

  const res = await consultar(
    DB_CMS,
    "INSERT INTO ciudades (id_estado, nombre_ciudad) VALUES (?, ?);",
    [idEstado, limpio],
  );
  return extraerInsertId(res);
}

async function obtenerOInsertarMunicipio(idCiudad, nombreMunicipio) {
  const limpio = limpiarTexto(nombreMunicipio);
  if (!idCiudad || !limpio) return null;

  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_municipio FROM municipios WHERE id_ciudad = ? AND LOWER(nombre_municipio) = LOWER(?) LIMIT 1;",
      [idCiudad, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_municipio;

  const res = await consultar(
    DB_CMS,
    "INSERT INTO municipios (id_ciudad, nombre_municipio) VALUES (?, ?);",
    [idCiudad, limpio],
  );
  return extraerInsertId(res);
}

async function obtenerOInsertarParroquia(idMunicipio, nombreParroquia) {
  const limpio = limpiarTexto(nombreParroquia);
  if (!idMunicipio || !limpio) return null;

  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_parroquia FROM parroquias WHERE id_municipio = ? AND LOWER(nombre_parroquia) = LOWER(?) LIMIT 1;",
      [idMunicipio, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_parroquia;

  const res = await consultar(
    DB_CMS,
    "INSERT INTO parroquias (id_municipio, nombre_parroquia) VALUES (?, ?);",
    [idMunicipio, limpio],
  );
  return extraerInsertId(res);
}

async function obtenerOInsertarCodigoPostal(idParroquia, codigoPostal) {
  const digitos = limpiarTexto(codigoPostal).match(/\d+/)?.[0] || "";
  if (!idParroquia || !digitos) return null;

  const numeroCP = Number(digitos);
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_codigo_postal FROM codigos_postales WHERE id_parroquia = ? AND numero_codigo_postal = ? LIMIT 1;",
      [idParroquia, numeroCP],
    ),
  );
  if (existente.length > 0) return existente[0].id_codigo_postal;

  const res = await consultar(
    DB_CMS,
    "INSERT INTO codigos_postales (id_parroquia, numero_codigo_postal) VALUES (?, ?);",
    [idParroquia, numeroCP],
  );
  return extraerInsertId(res);
}

export const GET = async () => {
  try {
    const datosUsuario = `
      SELECT id_persona, cedula, correo_electronico, id_rol
      FROM personas
      ORDER BY id_persona ASC;
    `;

    const consultarPaises = `
      SELECT
        p.name AS paises,
        GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS estados,
        GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ') AS ciudades
      FROM cities c
      JOIN states s ON c.state_id = s.id
      JOIN countries p ON s.country_id = p.id
      GROUP BY p.id
      ORDER BY p.name ASC;
    `;

    const consultarVenezuela = `
      SELECT
        GROUP_CONCAT(DISTINCT m.municipio ORDER BY m.id_estado SEPARATOR ', ') AS municipios,
        GROUP_CONCAT(DISTINCT p.parroquia ORDER BY p.parroquia SEPARATOR ', ') AS parroquias
      FROM municipios AS m
      JOIN parroquias AS p ON m.id_municipio = p.id_municipio;
    `;

    const [rawPersonas, rawPaises, rawVenezuela] = await Promise.all([
      consultar(DB_CMS, datosUsuario),
      consultar(DB_WORLD, consultarPaises),
      consultar(DB_VENEZUELA, consultarVenezuela),
    ]);

    return NextResponse.json(
      {
        personas: extraerFilas(rawPersonas),
        paises: extraerFilas(rawPaises),
        venezuela: extraerFilas(rawVenezuela),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en GET de usuarios/ubicaciones:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar la solicitud." },
      { status: 500 },
    );
  }
};

export const POST = async (request) => {
  try {
    const body = await request.json();
    const {
      nombres,
      apellido,
      cedula,
      sexo,
      nacionalidad,
      nacimiento,
      direccionDescripcion,
      pais,
      estado,
      ciudad,
      municipio,
      parroquia,
      codigo,
      facebook,
      instagram,
      x,
      tiktok,
      sitio_web,
      correo,
      claveHash,
      repetirClave,
      imagenSitioWeb,
    } = body ?? {};

    const nombreLimpio = limpiarTexto(nombres);
    const apellidoLimpio = limpiarTexto(apellido);
    const cedulaLimpia = limpiarTexto(cedula);
    const correoLimpio = limpiarTexto(correo);
    const clavePlana = typeof claveHash === "string" ? claveHash : "";

    if (!nombreLimpio || !correoLimpio || !clavePlana) {
      return NextResponse.json(
        { error: "Nombres, correo electrónico y contraseña son obligatorios." },
        { status: 400 },
      );
    }

    if (repetirClave !== undefined && clavePlana !== repetirClave) {
      return NextResponse.json(
        { error: "Las contraseñas no coinciden." },
        { status: 400 },
      );
    }

    const existenteCorreo = extraerFilas(
      await consultar(
        DB_CMS,
        "SELECT id_persona FROM personas WHERE correo_electronico = ? LIMIT 1;",
        [correoLimpio],
      ),
    );
    if (existenteCorreo.length > 0) {
      return NextResponse.json(
        { error: "El correo electrónico ya está registrado." },
        { status: 409 },
      );
    }

    const direccion =
      limpiarDireccion(direccionDescripcion) || "No especificada";
    const idPais = await obtenerOInsertarPais(pais);
    const idEstado = await obtenerOInsertarEstado(idPais, estado);
    const idCiudad = await obtenerOInsertarCiudad(idEstado, ciudad);
    const idMunicipio = await obtenerOInsertarMunicipio(idCiudad, municipio);
    const idParroquia = await obtenerOInsertarParroquia(idMunicipio, parroquia);
    const idCodigoPostal = await obtenerOInsertarCodigoPostal(
      idParroquia,
      codigo,
    );

    const resDireccion = await consultar(
      DB_CMS,
      "INSERT INTO direcciones (id_codigo_postal, direccion_completa) VALUES (?, ?);",
      [idCodigoPostal, direccion],
    );
    const idDireccion = extraerInsertId(resDireccion) || 1;

    const idGenero =
      sexo === "Masculino" || Number(sexo) === 1
        ? 1
        : sexo === "Femenino" || Number(sexo) === 2
          ? 2
          : 1;

    const idNacionalidad =
      nacionalidad === "V" ||
      nacionalidad === "Venezolano" ||
      Number(nacionalidad) === 1
        ? 1
        : 2;

    const idRol = 2;
    const esHashBcrypt = /^\$2[aby]\$\d{2}\$/.test(clavePlana);
    const claveFinal = esHashBcrypt ? clavePlana : await hash(clavePlana, 11);

    const cedulaNumerica =
      cedulaLimpia.replace(/\D+/g, "") !== ""
        ? Number(cedulaLimpia.replace(/\D+/g, ""))
        : 0;

    const fechaNacimientoValida =
      typeof nacimiento === "string" && /^\d{4}-\d{2}-\d{2}$/.test(nacimiento)
        ? nacimiento
        : "2000-01-01";

    const imagenWebLimpia =
      typeof imagenSitioWeb === "string" &&
      !imagenSitioWeb.startsWith("blob:") &&
      imagenSitioWeb.trim() !== ""
        ? imagenSitioWeb.trim()
        : null;

    const consultaGrabarPersonas = `
      INSERT INTO personas (
        id_genero,
        id_rol,
        id_nacionalidad,
        id_direccion,
        nombre,
        apellido,
        cedula,
        fecha_nacimiento,
        correo_electronico,
        clave,
        facebook,
        instagram,
        x,
        tiktok,
        sitio_web,
        url_imagen_pagina
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `;

    const grabadorPersonas = await consultar(DB_CMS, consultaGrabarPersonas, [
      idGenero,
      idRol,
      idNacionalidad,
      idDireccion,
      nombreLimpio,
      apellidoLimpio || "Sin apellido",
      cedulaNumerica,
      fechaNacimientoValida,
      correoLimpio,
      claveFinal,
      limpiarTexto(facebook) || null,
      limpiarTexto(instagram) || null,
      limpiarTexto(x) || null,
      limpiarTexto(tiktok) || null,
      limpiarTexto(sitio_web) || null,
      imagenWebLimpia,
    ]);

    const idPersonaCreada = extraerInsertId(grabadorPersonas);

    return NextResponse.json(
      {
        exitoso: true,
        id_persona: idPersonaCreada,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error al grabar los datos en POST:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al grabar los datos." },
      { status: 500 },
    );
  }
};
