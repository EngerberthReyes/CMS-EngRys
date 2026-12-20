import parse from "html-react-parser";
import stylesPaginaPrincipal from "../../app/CSS/styles-pagina-principal.module.css";

const DetailsCuatro = ({ description }) => {
  return (
    <section className="ProseMirror">
      <section className={stylesPaginaPrincipal.contenidoTexto}>
        {parse(description)}
      </section>
    </section>
  );
};

export default DetailsCuatro;
