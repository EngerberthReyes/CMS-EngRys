import parse from "html-react-parser";
import stylesPaginaPrincipal from "../../app/CSS/styles-pagina-principal.module.css";

const Details = ({ description }) => {
  return (
    <>
      <section className="ProseMirror">
        <section className={stylesPaginaPrincipal.contenidoTexto}>
          {parse(description)}
        </section>
      </section>
    </>
  );
};

export default Details;
