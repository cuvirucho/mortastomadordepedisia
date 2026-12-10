import React, { useEffect, useState } from "react";
import { escucharTodasLasMesas } from "../Firebase/PedidosMesa";
import { Link, useNavigate } from "react-router-dom";
import { obtenerPlatosComplejos } from "../Firebase/PlatosComplejos";
import Navar from "../utilidales/Navar";
import Homepediweb from "../Pedidoweb/Homepediweb";

const Home = () => {
  const navigate = useNavigate();

  const mesas = [1, 2, 3, 4];

  // 🔹 Mesas con pedidos activos desde Firestore (sin localStorage)
  const [mesasData, setMesasData] = useState({});
  useEffect(() => escucharTodasLasMesas(setMesasData), []);

  return (
    <section className="contfllhome">
      <article className="HEDER">
        <img
          className="LOGOIMG"
          src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731124196/Que_esperas_._dqfhgg.png"
          alt=""
        />
      </article>
      {/* borras local
      <button
        onClick={() => {
          localStorage.clear();
          alert("✅ LocalStorage borrado");
        }}
        style={{ backgroundColor: "red" }}
      >
        borrar localStorage
      </button>
*/}
      <article className="bodyhome">
        <h2 className="titulo"> Pedidos en el local </h2>

        <section className="mesasaconte">
          {mesas.map((num) => {
            const tienePedidos =
              (mesasData[`mesa${num}`]?.items || []).length > 0;

            return (
              <Link
                key={num}
                to={`/mesa/${num}`}
                className={`mesacard ${tienePedidos ? "mesa-con-pedidos" : ""}`}
              >
                <p>Mesa {num}</p>
                {tienePedidos && <p className="badge-pedido">Con pedido</p>}
              </Link>
            );
          })}
        </section>

        <section>
          <Homepediweb />
        </section>
      </article>
      <Navar />
    </section>
  );
};

export default Home;
