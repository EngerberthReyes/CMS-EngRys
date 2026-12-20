import parse from "html-react-parser";
import stylesPaginaPrincipal from "../../app/CSS/styles-pagina-principal.module.css";

const DetallesInicio = ({ Descripcion }) => {
  return (
    <>
      <section className="ProseMirror">
        <section className={stylesPaginaPrincipal.contenidoTexto}>
          {parse(Descripcion)}
        </section>
      </section>
    </>
  );
};

export default DetallesInicio;
