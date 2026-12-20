import parse from "html-react-parser";
import stylesPaginaPrincipal from "../../app/CSS/styles-pagina-principal.module.css";

const DetallesInicio = ({ descripcion }) => {
  return (
    <>
      <section className="ProseMirror">
        <section className={stylesPaginaPrincipal.contenidoTexto}>
          {parse(descripcion)}
        </section>
      </section>
    </>
  );
};

export default DetallesInicio;
