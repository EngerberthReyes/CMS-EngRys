export const EmailTemplate = ({ firstName = "Usuario", codigo = "" }) => {
  const nombreLimpio =
    typeof firstName === "string" && firstName.trim()
      ? firstName.trim()
      : "Usuario";
  const codigoLimpio = codigo ? String(codigo).trim() : "";

  return (
    <section
      style={{
        maxWidth: "600px",
        margin: "16px auto",
        padding: "28px 24px",
        color: "#eeeeee",
        backgroundColor: "#0f0f0f",
        borderRadius: "8px",
        fontFamily: "Arial, sans-serif",
        lineHeight: 1.5,
      }}
    >
      <h1
        style={{
          margin: "0 0 16px 0",
          fontSize: "24px",
          lineHeight: 1.3,
          color: "#ffffff",
          fontWeight: "bold",
        }}
      >
        Hola {nombreLimpio}, este es tu código para recuperar tu contraseña
      </h1>

      <p
        style={{
          margin: "0 0 20px 0",
          fontSize: "15px",
          color: "#cccccc",
        }}
      >
        Usa el siguiente código de verificación para continuar con el cambio de
        contraseña. Si no solicitaste este correo, puedes ignorarlo.
      </p>

      {codigoLimpio ? (
        <section
          style={{
            display: "inline-block",
            padding: "14px 24px",
            backgroundColor: "#1c1c1c",
            border: "1px solid #333333",
            borderRadius: "6px",
            fontSize: "28px",
            fontWeight: "bold",
            letterSpacing: "6px",
            color: "#ffffff",
          }}
        >
          {codigoLimpio}
        </section>
      ) : null}
    </section>
  );
};
