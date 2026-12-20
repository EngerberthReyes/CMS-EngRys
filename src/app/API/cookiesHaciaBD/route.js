import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { hash } from "bcryptjs";
import { consultar } from "@/mysql/base-de-datos";
import { validarUrlRed } from "@/utilidades/validarUrlRed";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

// Nombres que usa la página (camelCase) → nombre interno
const ALIAS = {
  nombreCompletoUsuario: "nombre_completo",
  correoElectronicoDeUsuario: "correo_electronico",
  fechaNacimiento: "fecha_nacimiento",
  sitioWeb: "sitio_web",
  claveDesencriptada: "clave",
  nacional: "nacionalidad",
  direccionCompleta: "direccion_completa",
  numeroCodigoPostal: "numero_codigo_postal",
};

// Columnas de `personas` que se guardan tal cual (texto)
const COLUMNAS_TEXTO = new Set(["descripcion_personal"]);
const COLUMNAS_REDES = new Set([
  "facebook",
  "instagram",
  "x",
  "tiktok",
  "sitio_web",
]);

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
  return typeof valor === "string" ? valor.trim() : String(valor ?? "").trim();
}

function sinEtiquetas(valor) {
  return typeof valor === "string" ? valor.replace(/<[^>]*>/g, "").trim() : "";
}

// Si el nombre completo cambió, intenta conservar la parte que no se editó
function repartirNombre(nuevoCompleto, nombreActual, apellidoActual) {
  const completo = nuevoCompleto.trim().replace(/\s+/g, " ");
  const nombre = (nombreActual || "").trim();
  const apellido = (apellidoActual || "").trim();

  if (nombre && completo.toLowerCase().startsWith(nombre.toLowerCase() + " ")) {
    return { nombre, apellido: completo.slice(nombre.length).trim() };
  }
  if (
    apellido &&
    completo.toLowerCase().endsWith(" " + apellido.toLowerCase())
  ) {
    return {
      nombre: completo.slice(0, completo.length - apellido.length).trim(),
      apellido,
    };
  }
  const partes = completo.split(" ");
  return { nombre: partes[0], apellido: partes.slice(1).join(" ") };
}

export const PUT = async (request) => {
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

    const idToken = payload?.idPersona ?? payload?.id_persona ?? null;
    if (!idToken) {
      return NextResponse.json(
        { error: "Token sin identificador de usuario." },
        { status: 401 },
      );
    }

    // Cualquier usuario autenticado (incluido el rol 2) puede editar SU perfil.
    const filasUsuario = extraerFilas(
      await consultar(
        DB_CMS,
        `SELECT id_persona, id_direccion, nombre, apellido
         FROM personas WHERE id_persona = ? LIMIT 1;`,
        [idToken],
      ),
    );
    if (filasUsuario.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }
    const { id_persona: idPersona, id_direccion: idDireccion } =
      filasUsuario[0];

    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Cuerpo de solicitud inválido." },
        { status: 400 },
      );
    }

    // 1) claves ya internas; 2) los nombres de la página las sobrescriben
    const entrada = {};
    for (const [campo, valor] of Object.entries(body)) {
      if (!(campo in ALIAS)) entrada[campo] = valor;
    }
    for (const [alias, interno] of Object.entries(ALIAS)) {
      if (alias in body) entrada[interno] = body[alias];
    }

    const sets = [];
    const valores = [];
    const actualizados = {};
    const agregar = (columna, valor) => {
      sets.push(`${columna} = ?`);
      valores.push(valor);
      actualizados[columna] = columna === "clave" ? true : valor;
    };

    // Cédula
    if (entrada.cedula !== undefined && limpiarTexto(entrada.cedula) !== "") {
      const digitos = limpiarTexto(entrada.cedula).replace(/\D+/g, "");
      if (digitos.length < 5 || digitos.length > 9) {
        return NextResponse.json(
          { error: "La cédula debe tener entre 5 y 9 dígitos." },
          { status: 400 },
        );
      }
      const repetida = extraerFilas(
        await consultar(
          DB_CMS,
          "SELECT id_persona FROM personas WHERE cedula = ? AND id_persona <> ? LIMIT 1;",
          [Number(digitos), idPersona],
        ),
      );
      if (repetida.length > 0) {
        return NextResponse.json(
          { error: "Esa cédula ya está registrada." },
          { status: 409 },
        );
      }
      agregar("cedula", Number(digitos));
    }

    // Correo
    if (
      entrada.correo_electronico !== undefined &&
      limpiarTexto(entrada.correo_electronico) !== ""
    ) {
      const correo = limpiarTexto(entrada.correo_electronico).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return NextResponse.json(
          { error: "Correo electrónico inválido." },
          { status: 400 },
        );
      }
      const repetido = extraerFilas(
        await consultar(
          DB_CMS,
          "SELECT id_persona FROM personas WHERE LOWER(correo_electronico) = ? AND id_persona <> ? LIMIT 1;",
          [correo, idPersona],
        ),
      );
      if (repetido.length > 0) {
        return NextResponse.json(
          { error: "Ese correo electrónico ya está registrado." },
          { status: 409 },
        );
      }
      agregar("correo_electronico", correo);
    }

    // Fecha de nacimiento: solo el formato AAAA-MM-DD que genera el formulario
    if (
      typeof entrada.fecha_nacimiento === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(entrada.fecha_nacimiento)
    ) {
      if (entrada.fecha_nacimiento > new Date().toISOString().slice(0, 10)) {
        return NextResponse.json(
          { error: "La fecha de nacimiento no puede ser futura." },
          { status: 400 },
        );
      }
      agregar("fecha_nacimiento", entrada.fecha_nacimiento);
    }

    // Nombre completo (solo si realmente cambió)
    const nombreActual = filasUsuario[0].nombre || "";
    const apellidoActual = filasUsuario[0].apellido || "";
    if (
      typeof entrada.nombre_completo === "string" &&
      entrada.nombre_completo.trim() !== "" &&
      entrada.nombre_completo.trim().replace(/\s+/g, " ") !==
        `${nombreActual} ${apellidoActual}`.trim()
    ) {
      const { nombre, apellido } = repartirNombre(
        entrada.nombre_completo,
        nombreActual,
        apellidoActual,
      );
      agregar("nombre", nombre);
      agregar("apellido", apellido || "Sin apellido");
    }

    // Redes sociales y descripción (vacío = borrar)
    for (const columna of [...COLUMNAS_REDES, ...COLUMNAS_TEXTO]) {
      if (entrada[columna] === undefined || entrada[columna] === null) continue;

      // Redes sociales y sitio web: se comprueba que el enlace sea correcto
      if (COLUMNAS_REDES.has(columna)) {
        const resultado = validarUrlRed(columna, entrada[columna]);
        if (!resultado.ok) {
          return NextResponse.json(
            { error: resultado.mensaje, campo: columna },
            { status: 400 },
          );
        }
        agregar(columna, resultado.vacio ? null : resultado.url);
        continue;
      }

      const texto =
        columna === "descripcion_personal"
          ? sinEtiquetas(String(entrada[columna]))
          : limpiarTexto(entrada[columna]);
      agregar(columna, texto === "" ? null : texto.slice(0, 255));
    }

    // Contraseña (solo si se escribió una nueva)
    if (typeof entrada.clave === "string" && entrada.clave.trim() !== "") {
      if (entrada.clave.length < 6) {
        return NextResponse.json(
          { error: "La contraseña debe tener al menos 6 caracteres." },
          { status: 400 },
        );
      }
      agregar("clave", await hash(entrada.clave, 11));
    }

    // Nacionalidad y género: solo valores reconocidos (nunca escribir NULL)
    if (entrada.nacionalidad !== undefined) {
      const t = limpiarTexto(entrada.nacionalidad).toLowerCase();
      if (["venezolano", "venezolana", "v", "1"].includes(t)) {
        agregar("id_nacionalidad", 1);
      } else if (["extranjero", "extranjera", "e", "2"].includes(t)) {
        agregar("id_nacionalidad", 2);
      }
    }
    const generoRaw = entrada.genero ?? entrada.id_genero;
    if (generoRaw !== undefined) {
      const t = limpiarTexto(generoRaw).toLowerCase();
      if (["masculino", "1"].includes(t)) agregar("id_genero", 1);
      else if (["femenino", "2"].includes(t)) agregar("id_genero", 2);
    }

    if (sets.length > 0) {
      await consultar(
        DB_CMS,
        `UPDATE personas SET ${sets.join(", ")} WHERE id_persona = ?;`,
        [...valores, idPersona],
      );
    }

    // Dirección (cada persona tiene su propia fila en `direcciones`)
    if (idDireccion && entrada.direccion_completa !== undefined) {
      const dir = sinEtiquetas(String(entrada.direccion_completa));
      await consultar(
        DB_CMS,
        "UPDATE direcciones SET direccion_completa = ? WHERE id_direccion = ?;",
        [dir || "No especificada", idDireccion],
      );
      actualizados.direccion_completa = dir || "No especificada";
    }

    // Código postal: los códigos se comparten entre usuarios, así que NO se
    // modifica la fila existente; se busca/crea una y se apunta la dirección a ella.
    if (idDireccion && entrada.numero_codigo_postal !== undefined) {
      const digitos = limpiarTexto(entrada.numero_codigo_postal).match(
        /\d+/,
      )?.[0];
      if (digitos) {
        const numero = Number(digitos);
        const actual = extraerFilas(
          await consultar(
            DB_CMS,
            `SELECT cp.id_parroquia, cp.numero_codigo_postal
             FROM direcciones d
             JOIN codigos_postales cp ON d.id_codigo_postal = cp.id_codigo_postal
             WHERE d.id_direccion = ? LIMIT 1;`,
            [idDireccion],
          ),
        );
        if (
          actual.length > 0 &&
          Number(actual[0].numero_codigo_postal) !== numero
        ) {
          const idParroquia = actual[0].id_parroquia;
          const existente = extraerFilas(
            await consultar(
              DB_CMS,
              "SELECT id_codigo_postal FROM codigos_postales WHERE id_parroquia = ? AND numero_codigo_postal = ? LIMIT 1;",
              [idParroquia, numero],
            ),
          );
          const idCodigo =
            existente.length > 0
              ? existente[0].id_codigo_postal
              : extraerInsertId(
                  await consultar(
                    DB_CMS,
                    "INSERT INTO codigos_postales (id_parroquia, numero_codigo_postal) VALUES (?, ?);",
                    [idParroquia, numero],
                  ),
                );
          await consultar(
            DB_CMS,
            "UPDATE direcciones SET id_codigo_postal = ? WHERE id_direccion = ?;",
            [idCodigo, idDireccion],
          );
          actualizados.numero_codigo_postal = numero;
        }
      }
    }

    return NextResponse.json(
      { actualizado: true, elementosActualizados: actualizados },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
