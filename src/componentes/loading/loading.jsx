import "../CSSComponentes/loading.css";

const Loading = () => {
  return (
    <>
      <section
        style={{
          display: "flex",
          columnGap: "1rem",
          margin: "2rem 0",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <section className="ytp-spinner" data-layer="4">
          <section>
            <section className="ytp-spinner-container">
              <section className="ytp-spinner-rotator">
                <section className="ytp-spinner-left">
                  <section className="ytp-spinner-circle"></section>
                </section>
                <section className="ytp-spinner-right">
                  <section className="ytp-spinner-circle"></section>
                </section>
              </section>
            </section>
          </section>
        </section>
        <p style={{ fontSize: "20px", margin: "0", color: "#008f39" }}>
          Capturando la Imagen del Sitio Web...
        </p>
      </section>
    </>
  );
};

export default Loading;
