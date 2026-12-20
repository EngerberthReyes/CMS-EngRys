import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { hash } from "bcryptjs";
import { consultar } from "@/mysql/base-de-datos";

const DB_CMS = process.env.DB_CMS_NAME || "cms";

function extraerFilas(resultado) {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
}

function esCorreoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

export async function POST(request) {
  try {
    const body = await request.json();
    const correoElectronico =
      typeof body?.correoElectronico === "string"
        ? body.correoElectronico.trim()
        : "";
    const codigo =
      body?.codigo !== undefined && body?.codigo !== null
        ? String(body.codigo).trim()
        : "";

    if (!correoElectronico || !esCorreoValido(correoElectronico)) {
      return NextResponse.json(
        { error: "Falta el correo electrónico o no es válido." },
        { status: 400 },
      );
    }

    if (!codigo) {
      return NextResponse.json(
        { error: "Falta el código de recuperación." },
        { status: 400 },
      );
    }

    const datosUsuario = `
      SELECT id_persona, nombre, correo_electronico
      FROM personas
      WHERE correo_electronico = ?
      LIMIT 1;
    `;
    const rawUsuario = await consultar(DB_CMS, datosUsuario, [
      correoElectronico,
    ]);
    const resultadoFiltrado = extraerFilas(rawUsuario);

    if (resultadoFiltrado.length === 0) {
      return NextResponse.json(
        {
          error: "No existe una cuenta registrada con ese correo electrónico.",
        },
        { status: 404 },
      );
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        type: "OAuth2",
        user: process.env.MAIL_USERNAME,
        pass: process.env.MAIL_PASSWORD,
        clientId: process.env.OAUTH_CLIENTID,
        clientSecret: process.env.OAUTH_CLIENT_SECRET,
        refreshToken: process.env.OAUTH_REFRESH_TOKEN,
        accessToken: process.env.OAUTH_ACCESS_TOKEN,
      },
    });

    const optionsEmail = {
      from: process.env.MAIL_USERNAME,
      to: correoElectronico,
      bcc: process.env.MAIL_USERNAME,
      subject: "Restablecer Contraseña - EpíComputers",
      text: `Este es un Mensaje de Recuperación Para su Contraseña: ${codigo}`,
    };

    await transporter.sendMail(optionsEmail);

    return NextResponse.json(
      {
        enviado: true,
        resultadoFiltrado,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error enviando email de recuperación:", error);
    return NextResponse.json(
      {
        error: "Error al enviar el correo.",
        detalle: error?.message || "Error interno",
      },
      { status: 500 },
    );
  }
}

export const PUT = async (request) => {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim() : "";
    const nuevaClave =
      typeof body?.nuevaClave === "string" ? body.nuevaClave : "";

    if (!email || !esCorreoValido(email)) {
      return NextResponse.json(
        { error: "Correo electrónico inválido." },
        { status: 400 },
      );
    }

    if (!nuevaClave || nuevaClave.trim().length < 4) {
      return NextResponse.json(
        { error: "La nueva contraseña no es válida." },
        { status: 400 },
      );
    }

    const datosUsuario = `
      SELECT id_persona
      FROM personas
      WHERE correo_electronico = ?
      LIMIT 1;
    `;
    const rawUsuario = await consultar(DB_CMS, datosUsuario, [email]);
    const filasUsuario = extraerFilas(rawUsuario);

    if (filasUsuario.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    const idPersona = filasUsuario[0].id_persona;
    const claveHash = await hash(nuevaClave, 11);

    const claveActualizar = `
      UPDATE personas
      SET clave = ?
      WHERE correo_electronico = ? AND id_persona = ?;
    `;
    const restablecerClave = await consultar(DB_CMS, claveActualizar, [
      claveHash,
      email,
      idPersona,
    ]);

    return NextResponse.json(
      {
        actualizado: true,
        restablecerClave,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error actualizando clave:", error);
    return NextResponse.json(
      {
        error: "Error interno al actualizar la contraseña.",
        detalle: error?.message || "Error interno",
      },
      { status: 500 },
    );
  }
};
