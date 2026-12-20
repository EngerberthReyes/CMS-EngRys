import { NextResponse } from "next/server";
import { verify } from "jsonwebtoken";
import { hash } from "bcryptjs";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";

const COLUMNAS_PERSONA = new Set([
  "nombre",
  "apellido",
  "fecha_nacimiento",
  "correo_electronico",
  "clave",
  "cedula",
  "facebook",
  "instagram",
  "x",
  "tiktok",
  "sitio_web",
  "descripcion_personal",
]);

function extraerFilas(resultado) {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
}

function limpiarTexto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

function sinEtiquetas(valor) {
  return typeof valor === "string" ? valor.replace(/<[^>]*>/g, "").trim() : "";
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

    const consultaUsuario = `
      SELECT id_persona, id_direccion
      FROM personas
      WHERE id_persona = ?
      LIMIT 1;
    `;
    const rawUsuario = await consultar(DB_CMS, consultaUsuario, [idToken]);
    const filasUsuario = extraerFilas(rawUsuario);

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

    const elementosActualizados = {};

    for (const [campo, valor] of Object.entries(body)) {
      if (valor === undefined || valor === null) {
        continue;
      }

      if (COLUMNAS_PERSONA.has(campo)) {
        if (campo === "clave") {
          const claveLimpia = String(valor);
          if (!claveLimpia.trim()) continue;
          const claveCifrada = await hash(claveLimpia, 11);
          await consultar(
            DB_CMS,
            "UPDATE personas SET clave = ? WHERE id_persona = ?;",
            [claveCifrada, idPersona],
          );
          elementosActualizados.clave = true;
        } else {
          const valorProcesado =
            campo === "descripcion_personal"
              ? sinEtiquetas(String(valor))
              : limpiarTexto(String(valor));
          await consultar(
            DB_CMS,
            `UPDATE personas SET ${campo} = ? WHERE id_persona = ?;`,
            [valorProcesado, idPersona],
          );
          elementosActualizados[campo] = valorProcesado;
        }
      } else if (campo === "nacionalidad") {
        const textoNac = limpiarTexto(String(valor));
        const idNacionalidad =
          textoNac === "Venezolano" || Number(valor) === 1 ? 1 : 2;
        await consultar(
          DB_CMS,
          "UPDATE personas SET id_nacionalidad = ? WHERE id_persona = ?;",
          [idNacionalidad, idPersona],
        );
        elementosActualizados.nacionalidad = textoNac;
      } else if (campo === "id_genero" || campo === "genero") {
        const textoGen = limpiarTexto(String(valor));
        const idGenero =
          textoGen === "Masculino" || Number(valor) === 1
            ? 1
            : textoGen === "Femenino" || Number(valor) === 2
              ? 2
              : Number(valor) || null;
        await consultar(
          DB_CMS,
          "UPDATE personas SET id_genero = ? WHERE id_persona = ?;",
          [idGenero, idPersona],
        );
        elementosActualizados[campo] = valor;
      } else if (campo === "direccion_completa") {
        const dirLimpia = sinEtiquetas(String(valor));
        if (idDireccion) {
          await consultar(
            DB_CMS,
            "UPDATE direcciones SET direccion_completa = ? WHERE id_direccion = ?;",
            [dirLimpia, idDireccion],
          );
        }
        elementosActualizados.direccion_completa = dirLimpia;
      } else if (campo === "numero_codigo_postal") {
        const cpLimpio = limpiarTexto(String(valor));
        if (idDireccion) {
          await consultar(
            DB_CMS,
            `UPDATE codigos_postales AS cod
             JOIN direcciones AS dirr ON dirr.id_codigo_postal = cod.id_codigo_postal
             SET cod.numero_codigo_postal = ?
             WHERE dirr.id_direccion = ?;`,
            [cpLimpio, idDireccion],
          );
        }
        elementosActualizados.numero_codigo_postal = cpLimpio;
      } else if (
        campo === "nombre_pais" ||
        campo === "nombre_estado" ||
        campo === "nombre_ciudad" ||
        campo === "nombre_municipio" ||
        campo === "nombre_parroquia"
      ) {
        // Evita mutar tablas catálogo compartidas; guarda el valor recibido para la UI/flujo actual
        elementosActualizados[campo] = limpiarTexto(String(valor));
      }
    }

    return NextResponse.json(elementosActualizados, { status: 200 });
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
