import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { hash } from "bcryptjs";
import crypto from "crypto";
import { consultar } from "@/mysql/base-de-datos";

const DB_CMS = process.env.DB_CMS_NAME || "cms";

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const esCorreoValido = (correo) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
};

const generarCodigoSeguro = (longitud = 11) => {
  const caracteres = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const bytes = crypto.randomBytes(longitud);
  let codigo = "";
  for (let i = 0; i < longitud; i++) {
    codigo += caracteres[bytes[i] % caracteres.length];
  }
  return codigo;
};

const crearTransportadorGmail = () => {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user: process.env.MAIL_USERNAME,
      clientId: process.env.OAUTH_CLIENTID,
      clientSecret: process.env.OAUTH_CLIENT_SECRET,
      refreshToken: process.env.OAUTH_REFRESH_TOKEN,
      accessToken: process.env.OAUTH_ACCESS_TOKEN,
    },
  });
};

// POST: Verifica el correo, genera código en servidor (10 min) y envía email
export const POST = async (request) => {
  try {
    const body = await request.json();
    const correoElectronico =
      typeof body?.correoElectronico === "string"
        ? body.correoElectronico.trim().toLowerCase()
        : "";

    if (!correoElectronico || !esCorreoValido(correoElectronico)) {
      return NextResponse.json(
        { error: "Falta el correo electrónico o no es válido." },
        { status: 400 },
      );
    }

    const filasUsuario = extraerFilas(
      await consultar(
        DB_CMS,
        `SELECT id_persona, nombre, correo_electronico
         FROM personas
         WHERE LOWER(correo_electronico) = ?
         LIMIT 1;`,
        [correoElectronico],
      ),
    );

    if (filasUsuario.length === 0) {
      return NextResponse.json(
        {
          error: "No existe una cuenta registrada con ese correo electrónico.",
        },
        { status: 404 },
      );
    }

    const usuario = filasUsuario[0];
    const codigo = generarCodigoSeguro(11);
    const expiraEn = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

    // Invalida códigos previos sin usar del mismo usuario
    await consultar(
      DB_CMS,
      `UPDATE codigos_recuperacion
       SET usado = 1
       WHERE id_persona = ? AND usado = 0;`,
      [usuario.id_persona],
    );

    // Guarda el nuevo código con expiración
    await consultar(
      DB_CMS,
      `INSERT INTO codigos_recuperacion (id_persona, codigo, expira_en, usado)
       VALUES (?, ?, ?, 0);`,
      [usuario.id_persona, codigo, expiraEn],
    );

    const transporter = crearTransportadorGmail();

    await transporter.sendMail({
      from: process.env.MAIL_USERNAME,
      to: usuario.correo_electronico,
      bcc: process.env.MAIL_USERNAME,
      subject: "Restablecer Contraseña - EpíComputers",
      text: `Este es un mensaje de recuperación para su contraseña. Su código es: ${codigo}. Expira en 10 minutos.`,
    });

    return NextResponse.json(
      {
        enviado: true,
        expiraEn: expiraEn.toISOString(),
        usuario: {
          correo_electronico: usuario.correo_electronico,
        },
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
};

// PUT: Valida código vigente y actualiza la contraseña en base de datos
export const PUT = async (request) => {
  try {
    const body = await request.json();
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const codigo =
      typeof body?.codigo === "string" ? body.codigo.trim().toUpperCase() : "";
    const nuevaClave =
      typeof body?.nuevaClave === "string" ? body.nuevaClave : "";

    if (!email || !esCorreoValido(email)) {
      return NextResponse.json(
        { error: "Correo electrónico inválido." },
        { status: 400 },
      );
    }

    if (!codigo) {
      return NextResponse.json(
        { error: "Falta el código de recuperación." },
        { status: 400 },
      );
    }

    if (!nuevaClave || nuevaClave.length < 8) {
      return NextResponse.json(
        { error: "La nueva contraseña debe tener al menos 8 caracteres." },
        { status: 400 },
      );
    }

    const filasUsuario = extraerFilas(
      await consultar(
        DB_CMS,
        `SELECT id_persona
         FROM personas
         WHERE LOWER(correo_electronico) = ?
         LIMIT 1;`,
        [email],
      ),
    );

    if (filasUsuario.length === 0) {
      return NextResponse.json(
        { error: "Usuario no encontrado." },
        { status: 404 },
      );
    }

    const idPersona = filasUsuario[0].id_persona;

    const filasCodigo = extraerFilas(
      await consultar(
        DB_CMS,
        `SELECT id_codigo, expira_en
         FROM codigos_recuperacion
         WHERE id_persona = ?
           AND codigo = ?
           AND usado = 0
         ORDER BY id_codigo DESC
         LIMIT 1;`,
        [idPersona, codigo],
      ),
    );

    if (filasCodigo.length === 0) {
      return NextResponse.json(
        { error: "El código de recuperación es inválido o ya fue utilizado." },
        { status: 400 },
      );
    }

    if (new Date(filasCodigo[0].expira_en) < new Date()) {
      return NextResponse.json(
        { error: "El código de recuperación ha expirado." },
        { status: 400 },
      );
    }

    const claveHash = await hash(nuevaClave, 11);

    await consultar(
      DB_CMS,
      `UPDATE personas
       SET clave = ?
       WHERE id_persona = ? AND LOWER(correo_electronico) = ?;`,
      [claveHash, idPersona, email],
    );

    await consultar(
      DB_CMS,
      `UPDATE codigos_recuperacion
       SET usado = 1
       WHERE id_codigo = ?;`,
      [filasCodigo[0].id_codigo],
    );

    return NextResponse.json(
      {
        actualizado: true,
        mensaje: "Contraseña actualizada correctamente.",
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
