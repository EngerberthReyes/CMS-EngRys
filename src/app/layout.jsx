import { Inter } from "next/font/google";
import "./globals.css";
import "../../node_modules/bootstrap/dist/css/bootstrap.min.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: {
    default: "Inicio | EpíComputers",
    template: "%s | EpíComputers",
  },
  icons: {
    icon: "/Imagenes/iconoNoLineal.png",
  },
};

const RootLayout = ({ children }) => {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <head>
        <title>CMS</title>
      </head>
      <body className={inter.className}>{children}</body>
    </html>
  );
};

export default RootLayout;
