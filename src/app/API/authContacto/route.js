import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { consultar } from "@/mysql/base-de-datos";

const DB_CMS = process.env.DB_CMS_NAME || "cms";
const MAIL_DESTINO =
  process.env.MAIL_TO || process.env.MAIL_USERNAME || "engerberthr73@gmail.com";

const extraerFilas = (resultado) => {
  if (Array.isArray(resultado) && Array.isArray(resultado[0])) {
    return resultado[0];
  }
  return Array.isArray(resultado) ? resultado : [];
};

const esCorreoValido = (correo) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
};

const crearTransportadorGmail = () => {
  const user = process.env.MAIL_USERNAME;
  const clientId = process.env.OAUTH_CLIENTID;
  const clientSecret = process.env.OAUTH_CLIENT_SECRET;
  const refreshToken = process.env.OAUTH_REFRESH_TOKEN;
  const accessToken = process.env.OAUTH_ACCESS_TOKEN;

  if (!user || !clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Faltan variables de entorno de correo (MAIL_USERNAME, OAUTH_CLIENTID, OAUTH_CLIENT_SECRET, OAUTH_REFRESH_TOKEN).",
    );
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      type: "OAuth2",
      user,
      clientId,
      clientSecret,
      refreshToken,
      ...(accessToken ? { accessToken } : {}),
    },
  });
};

export const POST = async (request) => {
  try {
    const body = await request.json();
    const nombre = typeof body?.nombre === "string" ? body.nombre.trim() : "";
    const asunto = typeof body?.asunto === "string" ? body.asunto.trim() : "";
    const mensaje =
      typeof body?.mensaje === "string" ? body.mensaje.trim() : "";
    const correo = typeof body?.correo === "string" ? body.correo.trim() : "";
    const telefono =
      body?.telefono !== undefined && body?.telefono !== null
        ? String(body.telefono).trim()
        : "";

    if (!correo || !esCorreoValido(correo)) {
      return NextResponse.json(
        { error: "Falta el correo electrónico o no es válido." },
        { status: 400 },
      );
    }

    if (!nombre || !asunto || !mensaje) {
      return NextResponse.json(
        { error: "Nombre, asunto y mensaje son obligatorios." },
        { status: 400 },
      );
    }

    const consultaUsuario = `
      SELECT id_persona, nombre, correo_electronico
      FROM personas
      WHERE correo_electronico = ?
      LIMIT 1;
    `;
    const rawUsuario = await consultar(DB_CMS, consultaUsuario, [correo]);
    const resultadoFiltrado = extraerFilas(rawUsuario);

    if (resultadoFiltrado.length === 0) {
      return NextResponse.json(
        {
          error: "El correo electrónico no está registrado.",
          resultadoFiltrado: [],
        },
        { status: 404 },
      );
    }

    const transporter = crearTransportadorGmail();

    const optionsEmail = {
      from: process.env.MAIL_USERNAME,
      replyTo: correo,
      to: MAIL_DESTINO,
      bcc: process.env.MAIL_USERNAME,
      subject: `Mensaje de Contacto Para EpíComputers: ${asunto}`,
      text: [
        `Nombre y Apellido: ${nombre}`,
        `Correo: ${correo}`,
        `Teléfono: ${telefono || "No indicado"}`,
        "",
        "Mensaje:",
        mensaje,
      ].join("\n"),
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
    console.error("Error enviando email:", error);
    return NextResponse.json(
      {
        error: "Error al enviar el correo.",
        detalle: error?.message || "Error interno",
      },
      { status: 500 },
    );
  }
};
