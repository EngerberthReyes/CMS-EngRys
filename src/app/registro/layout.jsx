export const metadata = {
  title: "Registro",
  icons: {
    icon: "/Imagenes/BarrancaAbajo.png",
    shortcut: "/Imagenes/BarrancaAbajo.png",
    apple: "/Imagenes/BarrancaAbajo.png",
  },
};

const RegistroLayout = ({ children }) => {
  return (
    <section
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
      }}
    >
      {children}
    </section>
  );
};

export default RegistroLayout;
