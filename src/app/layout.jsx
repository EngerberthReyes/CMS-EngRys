import { Inter } from "next/font/google";
import "./estilosGlobales.css";
import "../../node_modules/bootstrap/dist/css/bootstrap.min.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: {
    default: "EpíComputers",
    template: "%s | EpíComputers",
  },
  icons: {
    icon: "/Imagenes/BarrancaAbajo.png",
    shortcut: "/Imagenes/BarrancaAbajo.png",
    apple: "/Imagenes/BarrancaAbajo.png",
  },
};

const RootLayout = ({ children }) => {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <body className={inter.className}>{children}</body>
    </html>
  );
};

export default RootLayout;
