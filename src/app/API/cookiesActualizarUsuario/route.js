import { serialize } from "cookie";
import { sign, verify } from "jsonwebtoken";
import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { consultar } from "@/mysql/base-de-datos";

const JWT_SECRET = process.env.JWT_SECRET || "cambiar-este-secreto-en-env";
const DB_CMS = process.env.DB_CMS_NAME || "cms";
const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30;

function extraerFilas(resultado) {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
}

function tieneValor(valor) {
  return valor !== undefined && valor !== null && String(valor).trim() !== "";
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
      SELECT id_persona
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

    const idPersona = filasUsuario[0].id_persona;
    const body = await request.json();
    const datos =
      body?.datos && typeof body.datos === "object" ? body.datos : {};

    const candidatoActualizacion = {
      nombreCompletoUsuario: datos.nombreCompletoUsuario,
      cedula: datos.cedula,
      correoElectronicoDeUsuario: datos.correoElectronicoDeUsuario,
      fechaNacimiento: datos.fechaNacimiento,
      claveDesencriptada: datos.claveDesencriptada,
      direccionCompleta: body?.direccionCompleta ?? datos.direccionCompleta,
      descripcionPerfil: body?.descripcionPerfil ?? datos.descripcionPerfil,
      nacional: datos.nacional,
      genero: datos.genero,
      facebook: datos.facebook,
      instagram: datos.instagram,
      x: datos.x,
      tiktok: datos.tiktok,
      sitioWeb: datos.sitioWeb,
      numeroCodigoPostal: datos.numeroCodigoPostal,
      nombreParroquia: datos.nombreParroquia,
      nombreMunicipio: datos.nombreMunicipio,
      nombreCiudad: datos.nombreCiudad,
      nombreEstado: datos.nombreEstado,
      nombrePais: datos.nombrePais,
    };

    // Columnas directas en tabla `personas` (ajusta si alguna columna tiene otro nombre en tu esquema)
    const mapaColumnasPersona = {
      cedula: "cedula",
      correoElectronicoDeUsuario: "correo_electronico",
      fechaNacimiento: "fecha_nacimiento",
      facebook: "facebook",
      instagram: "instagram",
      x: "x",
      tiktok: "tiktok",
      sitioWeb: "sitio_web",
    };

    const setsSql = [];
    const valoresSql = [];
    const elementosActualizados = {};
    const { iat: _iat, exp: _exp, ...tokenLimpio } = payload;
    const nuevoPayload = { ...tokenLimpio, idPersona };

    for (const [claveEntrada, valor] of Object.entries(
      candidatoActualizacion,
    )) {
      if (!tieneValor(valor)) {
        continue;
      }

      if (claveEntrada === "claveDesencriptada") {
        const claveHasheada = await hash(String(valor), 10);
        setsSql.push("clave = ?");
        valoresSql.push(claveHasheada);
        elementosActualizados.clave = true;
        continue;
      }

      if (claveEntrada === "nombreCompletoUsuario") {
        const nombreLimpio = String(valor).trim();
        const partes = nombreLimpio.split(/\s+/);
        setsSql.push("nombre = ?");
        valoresSql.push(partes[0] || nombreLimpio);
        if (partes.length > 1) {
          setsSql.push("apellido = ?");
          valoresSql.push(partes.slice(1).join(" "));
        }
        nuevoPayload.nombreCompletoUsuario = nombreLimpio;
        nuevoPayload.nombreDeUsuario =
          partes.length >= 2
            ? `${partes[0]} ${partes[partes.length - 1]}`
            : partes[0] || nombreLimpio;
        elementosActualizados.nombreCompletoUsuario = nombreLimpio;
        continue;
      }

      const columnaBd = mapaColumnasPersona[claveEntrada];
      if (columnaBd) {
        setsSql.push(`${columnaBd} = ?`);
        valoresSql.push(valor);
      }

      nuevoPayload[claveEntrada] = valor;
      elementosActualizados[claveEntrada] = valor;
    }

    if (setsSql.length > 0) {
      const sqlUpdate = `
        UPDATE personas
        SET ${setsSql.join(", ")}
        WHERE id_persona = ?;
      `;
      await consultar(DB_CMS, sqlUpdate, [...valoresSql, idPersona]);
    }

    const nuevoToken = sign(nuevoPayload, JWT_SECRET, {
      expiresIn: THIRTY_DAYS_IN_SECONDS,
    });

    const nuevaCookie = serialize("cookieInformacion", nuevoToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: THIRTY_DAYS_IN_SECONDS,
      path: "/",
    });

    const response = NextResponse.json(
      {
        actualizado: true,
        elementosActualizados,
        sesionUsuario: nuevoPayload,
      },
      { status: 200 },
    );

    response.headers.set("Set-Cookie", nuevaCookie);
    return response;
  } catch (error) {
    console.error("Error al actualizar perfil y cookie JWT:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
};
