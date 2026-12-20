import { Resend } from "resend";
import { NextResponse } from "next/server";
import { EmailTemplate } from "@/componentes/email/email-template.jsx";
import { consultar } from "@/mysql/base-de-datos";

const RESEND_API_KEY = process.env.RESEND_API_KEY;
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

export const POST = async (request) => {
  try {
    if (!RESEND_API_KEY) {
      console.error("Falta configurar RESEND_API_KEY en el entorno.");
      return NextResponse.json(
        { error: "Servicio de correo no configurado." },
        { status: 500 },
      );
    }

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
        { error: "Correo electrónico inválido." },
        { status: 400 },
      );
    }

    if (!codigo) {
      return NextResponse.json(
        { error: "El código de recuperación es obligatorio." },
        { status: 400 },
      );
    }

    const consultaPersona = `
      SELECT nombre, apellido, correo_electronico
      FROM personas
      WHERE correo_electronico = ?
      LIMIT 1;
    `;
    const rawPersona = await consultar(DB_CMS, consultaPersona, [
      correoElectronico,
    ]);
    const filasPersona = extraerFilas(rawPersona);

    if (filasPersona.length === 0) {
      return NextResponse.json(
        {
          error: "No existe una cuenta registrada con ese correo electrónico.",
        },
        { status: 404 },
      );
    }

    const usuario = filasPersona[0];
    const nombreDestino =
      [usuario.nombre, usuario.apellido].filter(Boolean).join(" ").trim() ||
      "Usuario";

    const resend = new Resend(RESEND_API_KEY);
    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM || "EpíComputers <onboarding@resend.dev>",
      to: [correoElectronico],
      subject: "Recuperar Contraseña - EpíComputers",
      react: EmailTemplate({ firstName: nombreDestino, codigo }),
      text: `Tu código de recuperación de contraseña para EpíComputers es: ${codigo}`,
    });

    if (error) {
      console.error("Error devuelto por Resend:", error);
      return NextResponse.json(
        { error: "No se pudo enviar el correo de recuperación." },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        mensaje: "Todo salió bien",
        id: data?.id ?? null,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Error en POST de envío de correo:", error);
    return NextResponse.json(
      { error: "Error interno del servidor al enviar el correo." },
      { status: 500 },
    );
  }
};
