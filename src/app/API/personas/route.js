import { NextResponse } from "next/server";
import { hash, compare } from "bcryptjs";
import { consultar } from "@/mysql/base-de-datos";
import { validarUrlRed } from "@/utilidades/validarUrlRed";
import { sanitizarHtmlEditor } from "@/utilidades/sanitizarHtml";

export const dynamic = "force-dynamic";

const DB_CMS = process.env.DB_CMS_NAME || "cms";
const DB_WORLD = process.env.DB_WORLD_NAME || "world";
const DB_VENEZUELA = process.env.DB_VENEZUELA_NAME || "venezuela";

/* ───────────── utilidades ───────────── */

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

function esVenezuela(pais) {
  return limpiarTexto(pais).toLowerCase() === "venezuela";
}

/* ───────────── catálogos de ubicación (lectura) ─────────────
   Antes se usaba GROUP_CONCAT, que MySQL corta en 1024 caracteres
   (group_concat_max_len). Por eso solo llegaban unos pocos países/ciudades.
   Ahora cada nivel se consulta por separado y se devuelve como lista real. */

async function listarPaises() {
  return extraerFilas(
    await consultar(
      DB_WORLD,
      "SELECT id, name AS pais FROM countries ORDER BY name ASC;",
    ),
  );
}

async function listarEstados(pais) {
  if (esVenezuela(pais)) {
    return extraerFilas(
      await consultar(
        DB_VENEZUELA,
        "SELECT id_estado AS id, estado AS nombre FROM estados ORDER BY estado ASC;",
      ),
    );
  }
  return extraerFilas(
    await consultar(
      DB_WORLD,
      `SELECT s.id, s.name AS nombre
         FROM states s
         JOIN countries c ON s.country_id = c.id
        WHERE c.name = ?
        ORDER BY s.name ASC;`,
      [pais],
    ),
  );
}

async function listarCiudades(pais, estado) {
  if (esVenezuela(pais)) {
    return extraerFilas(
      await consultar(
        DB_VENEZUELA,
        `SELECT DISTINCT ci.ciudad AS nombre
           FROM ciudades ci
           JOIN estados e ON ci.id_estado = e.id_estado
          WHERE e.estado = ?
          ORDER BY ci.ciudad ASC;`,
        [estado],
      ),
    );
  }
  return extraerFilas(
    await consultar(
      DB_WORLD,
      `SELECT DISTINCT ci.name AS nombre
         FROM cities ci
         JOIN states s ON ci.state_id = s.id
         JOIN countries c ON s.country_id = c.id
        WHERE c.name = ? AND s.name = ?
        ORDER BY ci.name ASC;`,
      [pais, estado],
    ),
  );
}

async function listarMunicipios(estado) {
  return extraerFilas(
    await consultar(
      DB_VENEZUELA,
      `SELECT DISTINCT m.municipio AS nombre
         FROM municipios m
         JOIN estados e ON m.id_estado = e.id_estado
        WHERE e.estado = ?
        ORDER BY m.municipio ASC;`,
      [estado],
    ),
  );
}

async function listarParroquias(estado, municipio) {
  return extraerFilas(
    await consultar(
      DB_VENEZUELA,
      `SELECT DISTINCT p.parroquia AS nombre
         FROM parroquias p
         JOIN municipios m ON p.id_municipio = m.id_municipio
         JOIN estados e ON m.id_estado = e.id_estado
        WHERE e.estado = ? AND m.municipio = ?
        ORDER BY p.parroquia ASC;`,
      [estado, municipio],
    ),
  );
}

/* ───────────── escritura en CMS (obtener o insertar) ───────────── */

async function obtenerOInsertarPais(nombre) {
  const limpio = limpiarTexto(nombre) || "Venezuela";
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_pais FROM paises WHERE nombre_pais = ? LIMIT 1;",
      [limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_pais;
  return extraerInsertId(
    await consultar(DB_CMS, "INSERT INTO paises (nombre_pais) VALUES (?);", [
      limpio,
    ]),
  );
}

async function obtenerOInsertarEstado(idPais, nombre) {
  const limpio = limpiarTexto(nombre) || "No especificado";
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_estado FROM estados WHERE id_pais = ? AND nombre_estado = ? LIMIT 1;",
      [idPais, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_estado;
  return extraerInsertId(
    await consultar(
      DB_CMS,
      "INSERT INTO estados (id_pais, nombre_estado) VALUES (?, ?);",
      [idPais, limpio],
    ),
  );
}

async function obtenerOInsertarCiudad(idEstado, nombre) {
  const limpio = limpiarTexto(nombre) || "No especificada";
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_ciudad FROM ciudades WHERE id_estado = ? AND nombre_ciudad = ? LIMIT 1;",
      [idEstado, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_ciudad;
  return extraerInsertId(
    await consultar(
      DB_CMS,
      "INSERT INTO ciudades (id_estado, nombre_ciudad) VALUES (?, ?);",
      [idEstado, limpio],
    ),
  );
}

async function obtenerOInsertarMunicipio(idCiudad, nombre) {
  const limpio = limpiarTexto(nombre) || "No especificado";
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_municipio FROM municipios WHERE id_ciudad = ? AND nombre_municipio = ? LIMIT 1;",
      [idCiudad, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_municipio;
  return extraerInsertId(
    await consultar(
      DB_CMS,
      "INSERT INTO municipios (id_ciudad, nombre_municipio) VALUES (?, ?);",
      [idCiudad, limpio],
    ),
  );
}

async function obtenerOInsertarParroquia(idMunicipio, nombre) {
  const limpio = limpiarTexto(nombre) || "No especificada";
  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_parroquia FROM parroquias WHERE id_municipio = ? AND nombre_parroquia = ? LIMIT 1;",
      [idMunicipio, limpio],
    ),
  );
  if (existente.length > 0) return existente[0].id_parroquia;
  return extraerInsertId(
    await consultar(
      DB_CMS,
      "INSERT INTO parroquias (id_municipio, nombre_parroquia) VALUES (?, ?);",
      [idMunicipio, limpio],
    ),
  );
}

async function obtenerOInsertarCodigoPostal(idParroquia, codigo) {
  // El formulario envía "1000 - Distrito Capital": solo interesa el número.
  const digitos = String(codigo ?? "").match(/\d+/)?.[0];
  const numero = digitos ? Number(digitos) : null;

  const existente = extraerFilas(
    await consultar(
      DB_CMS,
      "SELECT id_codigo_postal FROM codigos_postales WHERE id_parroquia = ? AND numero_codigo_postal <=> ? LIMIT 1;",
      [idParroquia, numero],
    ),
  );
  if (existente.length > 0) return existente[0].id_codigo_postal;
  return extraerInsertId(
    await consultar(
      DB_CMS,
      "INSERT INTO codigos_postales (id_parroquia, numero_codigo_postal) VALUES (?, ?);",
      [idParroquia, numero],
    ),
  );
}

async function resolverIdCatalogo(tabla, columnaId, preferidos = []) {
  const filas = extraerFilas(
    await consultar(
      DB_CMS,
      `SELECT ${columnaId} FROM ${tabla} ORDER BY ${columnaId} ASC;`,
    ),
  );
  if (filas.length === 0) return 1;
  for (const pref of preferidos) {
    const encontrada = filas.find((f) => Number(f[columnaId]) === Number(pref));
    if (encontrada) return Number(encontrada[columnaId]);
  }
  return Number(filas[0][columnaId]);
}

/* ───────────── GET ─────────────
   /API/personas                                   → personas (cédula/correo) + países
   /API/personas?recurso=estados&pais=X            → estados
   /API/personas?recurso=ciudades&pais=X&estado=Y  → ciudades
   /API/personas?recurso=municipios&estado=Y       → municipios (Venezuela)
   /API/personas?recurso=parroquias&estado=Y&municipio=Z → parroquias (Venezuela) */

export const GET = async (request) => {
  try {
    const { searchParams } = new URL(request.url);
    const recurso = searchParams.get("recurso");
    const pais = limpiarTexto(searchParams.get("pais") || "");
    const estado = limpiarTexto(searchParams.get("estado") || "");
    const municipio = limpiarTexto(searchParams.get("municipio") || "");

    if (recurso === "estados") {
      if (!pais) return NextResponse.json({ estados: [] });
      return NextResponse.json({ estados: await listarEstados(pais) });
    }
    if (recurso === "ciudades") {
      if (!pais || !estado) return NextResponse.json({ ciudades: [] });
      return NextResponse.json({
        ciudades: await listarCiudades(pais, estado),
      });
    }
    if (recurso === "municipios") {
      if (!estado) return NextResponse.json({ municipios: [] });
      return NextResponse.json({ municipios: await listarMunicipios(estado) });
    }
    if (recurso === "parroquias") {
      if (!estado || !municipio) return NextResponse.json({ parroquias: [] });
      return NextResponse.json({
        parroquias: await listarParroquias(estado, municipio),
      });
    }

    // Carga inicial: solo cédulas/correos (NUNCA la clave) y la lista de países.
    const [rawPersonas, paises] = await Promise.all([
      consultar(
        DB_CMS,
        "SELECT cedula, correo_electronico FROM personas ORDER BY id_persona ASC;",
      ),
      listarPaises(),
    ]);

    return NextResponse.json(
      { personas: extraerFilas(rawPersonas), paises },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en GET:", error);
    return NextResponse.json(
      { error: "Ocurrió un error al procesar la solicitud." },
      { status: 500 },
    );
  }
};

/* ───────────── POST ───────────── */

export const POST = async (request) => {
  let paso = "leer_body";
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
    } = body ?? {};

    paso = "validar_entrada";
    const nombreLimpio = limpiarTexto(nombres);
    const apellidoLimpio = limpiarTexto(apellido);
    const correoLimpio = limpiarTexto(correo).toLowerCase();
    const clavePlana = typeof claveHash === "string" ? claveHash : "";

    if (!nombreLimpio || !correoLimpio || !clavePlana) {
      return NextResponse.json(
        { error: "Nombres, correo electrónico y contraseña son obligatorios." },
        { status: 400 },
      );
    }
    if (repetirClave !== undefined) {
      // El cliente envía el hash bcrypt en claveHash y la clave en claro en
      // repetirClave, por eso no se pueden comparar con !==.
      const venieneHasheada = /^\$2[aby]\$\d{2}\$/.test(clavePlana);
      const coinciden = venieneHasheada
        ? await compare(String(repetirClave), clavePlana)
        : clavePlana === repetirClave;
      if (!coinciden) {
        return NextResponse.json(
          { error: "Las contraseñas no coinciden." },
          { status: 400 },
        );
      }
    }

    const soloDigitosCedula = String(cedula ?? "").replace(/\D+/g, "");
    if (soloDigitosCedula.length < 5 || soloDigitosCedula.length > 9) {
      return NextResponse.json(
        { error: "La cédula debe tener entre 5 y 9 dígitos." },
        { status: 400 },
      );
    }

    // Redes sociales y sitio web: deben ser enlaces correctos (son opcionales)
    const redesValidadas = {};
    for (const [campo, valor] of Object.entries({
      facebook,
      instagram,
      x,
      tiktok,
      sitio_web,
    })) {
      const resultado = validarUrlRed(campo, valor);
      if (!resultado.ok) {
        return NextResponse.json(
          { error: resultado.mensaje, campo },
          { status: 400 },
        );
      }
      redesValidadas[campo] = resultado.vacio ? null : resultado.url;
    }

    paso = "verificar_correo";
    const existeCorreo = extraerFilas(
      await consultar(
        DB_CMS,
        "SELECT id_persona FROM personas WHERE LOWER(correo_electronico) = ? LIMIT 1;",
        [correoLimpio],
      ),
    );
    if (existeCorreo.length > 0) {
      return NextResponse.json(
        { error: "El correo electrónico ya está registrado." },
        { status: 409 },
      );
    }

    paso = "grabar_ubicacion_y_direccion";
    // Se conserva el formato del editor, pero se eliminan etiquetas peligrosas
    const direccionHtml = sanitizarHtmlEditor(direccionDescripcion, 2000);
    const direccion = direccionHtml || "No especificada";

    const idPais = await obtenerOInsertarPais(pais);
    const idEstado = await obtenerOInsertarEstado(idPais, estado);
    const idCiudad = await obtenerOInsertarCiudad(idEstado, ciudad);
    const idMunicipio = await obtenerOInsertarMunicipio(idCiudad, municipio);
    const idParroquia = await obtenerOInsertarParroquia(idMunicipio, parroquia);
    const idCodigoPostal = await obtenerOInsertarCodigoPostal(
      idParroquia,
      codigo,
    );

    let idDireccion = extraerInsertId(
      await consultar(
        DB_CMS,
        "INSERT INTO direcciones (id_codigo_postal, direccion_completa) VALUES (?, ?);",
        [idCodigoPostal, direccion],
      ),
    );
    if (!idDireccion) {
      idDireccion = await resolverIdCatalogo(
        "direcciones",
        "id_direccion",
        [1],
      );
    }

    paso = "resolver_catalogos";
    const idGenero = await resolverIdCatalogo(
      "generos",
      "id_genero",
      sexo === "Masculino" || Number(sexo) === 1 ? [1, 2] : [2, 1],
    );
    const idNacionalidad = await resolverIdCatalogo(
      "nacionalidades",
      "id_nacionalidad",
      nacionalidad === "V" ||
        nacionalidad === "Venezolano" ||
        Number(nacionalidad) === 1
        ? [1, 2]
        : [2, 1],
    );
    const idRol = await resolverIdCatalogo("roles", "id_rol", [2, 1]);

    paso = "grabar_persona";
    const digitosCedula = String(cedula ?? "").replace(/\D+/g, "");
    const cedulaNumerica = digitosCedula !== "" ? Number(digitosCedula) : 0;

    const fechaNacimientoValida =
      typeof nacimiento === "string" && /^\d{4}-\d{2}-\d{2}$/.test(nacimiento)
        ? nacimiento
        : "2000-01-01";

    const esHashBcrypt = /^\$2[aby]\$\d{2}\$/.test(clavePlana);
    const claveFinal = esHashBcrypt ? clavePlana : await hash(clavePlana, 11);

    const grabadorPersonas = await consultar(
      DB_CMS,
      `INSERT INTO personas (
        id_genero, id_rol, id_nacionalidad, id_direccion,
        nombre, apellido, cedula, fotoPerfil, fecha_nacimiento,
        correo_electronico, clave, descripcion_personal,
        facebook, instagram, x, tiktok, sitio_web, url_imagen_pagina
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        idGenero,
        idRol,
        idNacionalidad,
        idDireccion,
        nombreLimpio,
        apellidoLimpio || "Sin Apellido",
        cedulaNumerica,
        "/BarrancaAbajo.jpg",
        fechaNacimientoValida,
        correoLimpio,
        claveFinal,
        direccionHtml || null,
        redesValidadas.facebook,
        redesValidadas.instagram,
        redesValidadas.x,
        redesValidadas.tiktok,
        redesValidadas.sitio_web,
        null,
      ],
    );

    return NextResponse.json(
      { exitoso: true, id_persona: extraerInsertId(grabadorPersonas) },
      { status: 201 },
    );
  } catch (error) {
    console.error(`Error al grabar los datos [${paso}]:`, error);
    return NextResponse.json(
      {
        error: "Ocurrió un error al grabar los datos.",
        paso,
        detalle:
          process.env.NODE_ENV !== "production" ? error?.message : undefined,
      },
      { status: 500 },
    );
  }
};
