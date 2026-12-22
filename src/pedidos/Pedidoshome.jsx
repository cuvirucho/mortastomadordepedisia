import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { obtenerPlatosComplejos } from "../Firebase/PlatosComplejos";
import Navar from "../utilidales/Navar";
import { guardarPedidoMesa } from "../Firebase/PedidosMesa";
import { db } from "../Firebase/Firebase";
import { doc, getDoc } from "firebase/firestore";

const Pedidoshome = () => {
  const [menu, setMenu] = useState({});
  const { numero } = useParams();
  const navigation = useNavigate();
  const [pedidoExistente, setPedidoExistente] = useState([]);
  const [pagadosExistente, setPagadosExistente] = useState([]);
  const [pagosPorItemExistente, setPagosPorItemExistente] = useState({});
  const [extras, setExtras] = useState({});
  const [cantidades, setCantidades] = useState({});
  const [search, setSearch] = useState("");
  const [ordenes, setOrdenes] = useState([]);
  // console.log(ordenes);

  const ira = () => {
    navigation(`/mesa/${numero}`); // Ruta que definiste en App
  };

  // Estado para mostrar/ocultar modal carrito
  const [modalVisible, setModalVisible] = useState(false);

  // Estado para modal de confirmación de pedido agregado
  const [modalConfirmacion, setModalConfirmacion] = useState(false);
  const [pedidoAgregado, setPedidoAgregado] = useState(null);

  // 🔹 Cargar pedido existente de la mesa desde Firestore (1 lectura al montar)
  useEffect(() => {
    const cargarPedidoExistente = async () => {
      try {
        const snap = await getDoc(doc(db, "pedidos", `mesa${numero}`));
        if (snap.exists()) {
          const d = snap.data();
          if (Array.isArray(d.items)) setPedidoExistente(d.items);
          if (Array.isArray(d.pagados)) setPagadosExistente(d.pagados);
          if (d.pagosPorItem && typeof d.pagosPorItem === "object") {
            setPagosPorItemExistente(d.pagosPorItem);
          }
        }
      } catch (e) {
        console.error("Error cargando pedido existente:", e);
      }
    };
    cargarPedidoExistente();
  }, [numero]);

  useEffect(() => {
    const cargarPlatos = async () => {
      try {
        const data = await obtenerPlatosComplejos(
          "principamorasadmi@moritas.com",
        );
        setMenu(data || {});
      } catch (e) {
        console.error("Error cargando platos complejos:", e);
      }
    };
    cargarPlatos();
  }, []);

  const platosFiltrados = Object.values(menu).filter((plato) =>
    plato.alias.some((nombre) =>
      nombre.toLowerCase().includes(search.toLowerCase()),
    ),
  );

  const desayunos = platosFiltrados.filter(
    (plato) => plato.tipo === "desayuno",
  );
  const desatigrillos = platosFiltrados.filter(
    (plato) => plato.tipo === "tigrillo",
  );
  const pancakes = platosFiltrados.filter((plato) => plato.tipo === "pancakes");
  const conbos = platosFiltrados.filter((plato) => plato.tipo === "combos");
  const bolones = platosFiltrados.filter((plato) => plato.tipo === "bolones");
  const bebidas = platosFiltrados.filter((plato) => plato.tipo === "bebidas");

  const handleExtraChange = (key, value) => {
    setExtras((prev) => ({ ...prev, [key]: value }));
  };

  const handleCantidadChange = (key, delta) => {
    setCantidades((prev) => {
      const nuevaCantidad = Math.max(1, (prev[key] || 1) + delta);
      return { ...prev, [key]: nuevaCantidad };
    });
  };

  const handleAgregarPedido = (key, plato) => {
    const cantidad = cantidades[key] || 1;
    // console.log(menu, "platosdefirbaseyaeditado");

    // respuestas de selects
    const respuestasSelect = selecciones[key] || {};

    // texto libre
    const detalleTexto = extras[key];

    // 🔹 construir detalle final
    let detalleFinal = {};

    if (Object.keys(respuestasSelect).length > 0) {
      detalleFinal = respuestasSelect;
    }

    if (detalleTexto && detalleTexto.trim() !== "") {
      detalleFinal = {
        ...detalleFinal,
        Detalle: detalleTexto,
      };
    }

    const nuevosPedidos = Array(cantidad)
      .fill()
      .map(() => ({
        id: Math.random().toString(36).substr(2, 9),
        nombre: plato.alias[0],
        detalle: Object.keys(detalleFinal).length > 0 ? detalleFinal : null,
        cheftom: plato.cheftom,
        tipo: plato.tipo,
        precioVenta: plato.precioVenta,
        ingredientes: plato.ingredientes || [],
      }));

    setOrdenes((prev) => [...prev, ...nuevosPedidos]);

    // Mostrar modal de confirmación
    setPedidoAgregado({
      nombre: plato.alias[0],
      cantidad: cantidad,
      detalle: Object.keys(detalleFinal).length > 0 ? detalleFinal : null,
    });
    setModalConfirmacion(true);

    // limpiar estados
    setSelecciones((prev) => {
      const copia = { ...prev };
      delete copia[key];
      return copia;
    });

    setExtras((prev) => {
      const copia = { ...prev };
      delete copia[key];
      return copia;
    });

    setCantidades((prev) => ({ ...prev, [key]: 1 }));
  };

  /* enviar orden*/

  const enviarOrden = () => {
    if (ordenes.length === 0) {
      alert("⚠️ No hay nada en la orden.");
      return;
    }

    // Combinar con lo que ya había en Firestore
    const pedidosCombinados = [...pedidoExistente, ...ordenes];
    const esNuevo = pedidoExistente.length === 0;

    const resumen = pedidosCombinados.map((o) => `${o.nombre}`).join(" | ");
    alert("✅ Tu pedido ha sido enviado: " + resumen + ". ¡Gracias!");

    // Guardar en Firebase (única fuente de verdad)
    guardarPedidoMesa(
      numero,
      pedidosCombinados,
      pagadosExistente,
      pagosPorItemExistente,
      esNuevo,
    );

    setOrdenes([]);
    ira();
  };

  /*fin d eenviar oden */

  /*pedido extraoduinario*/
  const [pedidoextaroer, setpedidoextaroer] = useState(false);

  const pediextaror = () => {
    setpedidoextaroer(!pedidoextaroer);
  };

  // ... dentro de tu componente Pedidoshome

  // Estado del formulario extraordinario
  const [pedidoExtra, setPedidoExtra] = useState({
    nombre: "",
    costo: "",
    detalle: "",
  });

  const handleChangeExtra = (e) => {
    const { name, value } = e.target;
    setPedidoExtra((prev) => ({ ...prev, [name]: value }));
  };

  const handleGuardarExtra = () => {
    if (!pedidoExtra.nombre || !pedidoExtra.costo) {
      alert("⚠️ Debes ingresar nombre y costo");
      return;
    }

    const nuevoPedido = {
      id: Math.random().toString(36).substr(2, 9),
      nombre: pedidoExtra.nombre,
      detalle: pedidoExtra.detalle,
      tipo: "extraordinario",
      precioVenta: parseFloat(pedidoExtra.costo),
      ingredientes: [],
    };

    setOrdenes((prev) => [...prev, nuevoPedido]);
    alert("✅ Pedido extraordinario agregado");

    // Resetear formulario
    setPedidoExtra({ nombre: "", costo: "", detalle: "" });
    setpedidoextaroer(false); // cerrar formulario
  };

  /*borarar item en el carrito */

  // Función para eliminar un pedido del carrito
  const eliminarPedido = (id) => {
    setOrdenes((prev) => prev.filter((item) => item.id !== id));
  };

  /*pegtuasdepto*/
  // 🔹 Diccionario global de preguntas/opciones (100% definido por ti)
  const preguntasOpciones = {
    huevos: {
      pregunta: "Huevos:",
      opciones: ["Revueltos", "Fritos", "Tibios", "Duros"],
    },
    "bebida caliente": {
      pregunta: "Bebida caliente:",
      opciones: ["Cafe", "Café con leche", "Té"],
    },
    "bebida fría": {
      pregunta: "Jugo:",
      opciones: ["Mora", "Fresa", "Papaya"],
    },
    Pancakes: {
      pregunta: "¿Pancakes o Waffles?",
      opciones: ["Pancakes", "Waffles"],
    },
  };

  const [selecciones, setSelecciones] = useState({});

  const handleSeleccion = (platoKey, pregunta, opcion) => {
    setSelecciones((prev) => ({
      ...prev,
      [platoKey]: {
        ...(prev[platoKey] || {}),
        [pregunta]: opcion,
      },
    }));
  };

  return (
    <article className="contefull">
      <article className="HEDER">
        <img
          className="LOGOIMG"
          src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731124196/Que_esperas_._dqfhgg.png"
          alt=""
        />
      </article>

      <div className="coterbrbu">
        <input
          type="text"
          placeholder="Buscar plato..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="barra-busqueda"
        />

        {/* Botón carrito */}
        <button
          onClick={() => setModalVisible(true)}
          className="btncarrito"
          aria-label="Ver carrito"
        >
          🛒
          {ordenes.length > 0 && <span className="indicadordepds"></span>}
        </button>
      </div>

      {pedidoextaroer ? (
        <>
          {pedidoextaroer && (
            <div className="form-extra">
              <h3>Pedido Extraordinario</h3>
              <input
                type="text"
                name="nombre"
                placeholder="Nombre del pedido"
                value={pedidoExtra.nombre}
                onChange={handleChangeExtra}
              />
              <input
                type="number"
                name="costo"
                placeholder="Costo"
                value={pedidoExtra.costo}
                onChange={handleChangeExtra}
              />
              <textarea
                name="detalle"
                placeholder="Detalles adicionales"
                value={pedidoExtra.detalle}
                onChange={handleChangeExtra}
              />
              <button onClick={handleGuardarExtra}>
                Guardar pedido extraordinario
              </button>
              <button
                onClick={() => setpedidoextaroer(false)}
                className="btn-cancelar"
              >
                Cancelar
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <button className="bntector" onClick={pediextaror}>
            Pedido extraordinario
          </button>

          <section className="contepatps">
            {Object.keys(menu).length === 0 ? (
              <p
                style={{
                  textAlign: "center",
                  fontSize: "1.2rem",
                  color: "#6f00ff",
                }}
              >
                ⏳ Cargando...
              </p>
            ) : null}

            {desayunos.length > 0 ? (
              <div className="contedesaynos">
                <p className="tiosdesyunos">Desayunos</p>

                <ul className="lista-desayunos">
                  {desayunos.map((plato) => {
                    const key = `desayuno-${plato.alias[0]}`;
                    return (
                      <li className="plato-item" key={key}>
                        <p>
                          <strong>{plato.alias[0]}</strong>
                        </p>

                        <div className="cantidad-container">
                          <button onClick={() => handleCantidadChange(key, -1)}>
                            -
                          </button>
                          <span className="cari">{cantidades[key] || 1}</span>
                          <button onClick={() => handleCantidadChange(key, 1)}>
                            +
                          </button>
                        </div>

                        {plato.preguntas &&
                          Object.keys(plato.preguntas).map((preguntaKey) => {
                            const config = preguntasOpciones[preguntaKey];
                            if (!config) return null;

                            return (
                              <div key={preguntaKey} className="modal-item">
                                <label className="lberpreguta">
                                  {config.pregunta}
                                </label>

                                <select
                                  className="selectpregunta"
                                  value={selecciones[key]?.[preguntaKey] || ""}
                                  onChange={(e) =>
                                    handleSeleccion(
                                      key,
                                      preguntaKey,
                                      e.target.value,
                                    )
                                  }
                                >
                                  <option value="">Seleccione</option>
                                  {config.opciones.map((op) => (
                                    <option
                                      className="iputisel"
                                      key={op}
                                      value={op}
                                    >
                                      {op}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })}

                        <button
                          className="btnagrag"
                          onClick={() => handleAgregarPedido(key, plato)}
                        >
                          Agregar el pedido
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {desatigrillos.length > 0 ? (
              <div className="contedesaynos">
                <p className="tiotigrillo">Tigrillos</p>

                <ul className="lista-desayunos">
                  {desatigrillos.map((plato) => {
                    const key = `tigrillo-${plato.alias[0]}`;
                    return (
                      <li className="plato-item" key={key}>
                        <p>
                          <strong>{plato.alias[0]}</strong>
                        </p>

                        <div className="cantidad-container">
                          <button onClick={() => handleCantidadChange(key, -1)}>
                            -
                          </button>
                          <span className="cari">{cantidades[key] || 1}</span>
                          <button onClick={() => handleCantidadChange(key, 1)}>
                            +
                          </button>
                        </div>

                        <input
                          type="text"
                          className="nota-input"
                          placeholder="Detalles"
                          value={extras[key] || ""}
                          onChange={(e) =>
                            handleExtraChange(key, e.target.value)
                          }
                        />

                        <button
                          className="btnagrag"
                          onClick={() => handleAgregarPedido(key, plato)}
                        >
                          Agregar el pedido
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {bolones.length > 0 ? (
              <div className="contedesaynos">
                <p className="tiotigrillo">Bolones</p>
                <ul className="lista-desayunos">
                  {bolones.map((plato) => {
                    const key = `tigrillo-${plato.alias[0]}`;
                    return (
                      <li className="plato-item" key={key}>
                        <p>
                          <strong>{plato.alias[0]}</strong>
                        </p>

                        <div className="cantidad-container">
                          <button onClick={() => handleCantidadChange(key, -1)}>
                            -
                          </button>
                          <span className="cari">{cantidades[key] || 1}</span>
                          <button onClick={() => handleCantidadChange(key, 1)}>
                            +
                          </button>
                        </div>

                        <input
                          type="text"
                          className="nota-input"
                          placeholder="Detalles"
                          value={extras[key] || ""}
                          onChange={(e) =>
                            handleExtraChange(key, e.target.value)
                          }
                        />

                        <button
                          className="btnagrag"
                          onClick={() => handleAgregarPedido(key, plato)}
                        >
                          Agregar el pedido
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {pancakes.length > 0 ? (
              <div className="contedesaynos">
                <p className="tiosdesyunos">Pancakes</p>
                <ul className="lista-desayunos">
                  {pancakes.map((plato) => {
                    const key = `pancakes-${plato.alias[0]}`;
                    return (
                      <li className="plato-item" key={key}>
                        <p>
                          <strong>{plato.alias[0]}</strong>
                        </p>

                        <div className="cantidad-container">
                          <button onClick={() => handleCantidadChange(key, -1)}>
                            -
                          </button>
                          <span className="cari">{cantidades[key] || 1}</span>
                          <button onClick={() => handleCantidadChange(key, 1)}>
                            +
                          </button>
                        </div>

                        <input
                          type="text"
                          className="nota-input"
                          placeholder="Detalles"
                          value={extras[key] || ""}
                          onChange={(e) =>
                            handleExtraChange(key, e.target.value)
                          }
                        />

                        <button
                          className="btnagrag"
                          onClick={() => handleAgregarPedido(key, plato)}
                        >
                          Agregar el pedido
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {conbos.length > 0 ? (
              <div className="contedesaynos">
                <p className="tiosdesyunos">Combos</p>
                <ul className="lista-desayunos">
                  {conbos.map((plato) => {
                    const key = `pancakes-${plato.alias[0]}`;

                    return (
                      <li className="plato-item" key={key}>
                        <p>
                          <strong>{plato.alias[0]}</strong>
                        </p>

                        <div className="cantidad-container">
                          <button onClick={() => handleCantidadChange(key, -1)}>
                            -
                          </button>
                          <span className="cari">{cantidades[key] || 1}</span>
                          <button onClick={() => handleCantidadChange(key, 1)}>
                            +
                          </button>
                        </div>

                        <input
                          type="text"
                          className="nota-input"
                          placeholder="Detalles"
                          value={extras[key] || ""}
                          onChange={(e) =>
                            handleExtraChange(key, e.target.value)
                          }
                        />

                        <button
                          className="btnagrag"
                          onClick={() => handleAgregarPedido(key, plato)}
                        >
                          Agregar el pedido
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}

            {bebidas.length > 0 ? (
              <div className="contedesaynos">
                <p className="tiosdesyunos">Bebidas</p>
                <ul className="lista-desayunos">
                  {bebidas.map((plato) => {
                    const key = `pancakes-${plato.alias[0]}`;
                    return (
                      <li className="plato-item" key={key}>
                        <p>
                          <strong>{plato.alias[0]}</strong>
                        </p>

                        <div className="cantidad-container">
                          <button onClick={() => handleCantidadChange(key, -1)}>
                            -
                          </button>
                          <span className="cari">{cantidades[key] || 1}</span>
                          <button onClick={() => handleCantidadChange(key, 1)}>
                            +
                          </button>
                        </div>

                        <input
                          type="text"
                          className="nota-input"
                          placeholder="Detalles"
                          value={extras[key] || ""}
                          onChange={(e) =>
                            handleExtraChange(key, e.target.value)
                          }
                        />

                        <button
                          className="btnagrag"
                          onClick={() => handleAgregarPedido(key, plato)}
                        >
                          Agregar el pedido
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </section>
        </>
      )}

      {/* Modal carrito */}
      {modalVisible && (
        <div
          onClick={() => setModalVisible(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            color: " #6f00ff",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()} // evitar que cierre al hacer click dentro
            style={{
              backgroundColor: "white",
              padding: 20,
              borderRadius: 10,
              maxWidth: "90%",
              maxHeight: "80%",
              overflowY: "auto",
              width: "400px",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 2px 10px rgba(0,0,0,0.3)",
              position: "relative",
            }}
          >
            <button
              onClick={() => setModalVisible(false)}
              style={{
                position: "absolute",
                top: 10,
                right: 10,
                background: "transparent",
                border: "none",
                fontSize: "20px",
                cursor: "pointer",
              }}
              aria-label="Cerrar carrito"
            >
              ×
            </button>

            <h2>Carrito de Pedidos</h2>

            {ordenes.length === 0 ? (
              <p>No hay pedidos agregados.</p>
            ) : (
              <div className="conteordene">
                <ul style={{ listStyle: "none", padding: 0 }}>
                  {ordenes.map((item) => (
                    <li key={item.id} className="rmunpedi">
                      <strong className="brdpltyo">{item.nombre}</strong>
                      {item.detalle && (
                        <ul className="detallespedidos">
                          {Object.entries(item.detalle).map(([k, v]) => (
                            <li key={k}>
                              <strong>{k}:</strong> {v}
                            </li>
                          ))}
                        </ul>
                      )}
                      <small style={{ color: "#555" }}>Tipo: {item.tipo}</small>
                      <button
                        onClick={() => eliminarPedido(item.id)}
                        className="btnelimi"
                      >
                        x
                      </button>
                    </li>
                  ))}
                </ul>

                <button onClick={enviarOrden} className="btnenviarpedo">
                  enviar orden
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal confirmación pedido agregado */}
      {modalConfirmacion && pedidoAgregado && (
        <div
          onClick={() => setModalConfirmacion(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 10000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: "white",
              padding: 25,
              borderRadius: 12,
              maxWidth: "90%",
              width: "350px",
              textAlign: "center",
              boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
            }}
          >
            <h2 style={{ color: "#6f00ff", marginBottom: 15 }}>
              ✅ Pedido Agregado
            </h2>
            <p
              style={{ fontSize: "1.2rem", fontWeight: "bold", color: "#333" }}
            >
              {pedidoAgregado.nombre}
            </p>
            <p style={{ color: "#666" }}>Cantidad: {pedidoAgregado.cantidad}</p>
            {pedidoAgregado.detalle && (
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "10px 0",
                  textAlign: "left",
                }}
              >
                {Object.entries(pedidoAgregado.detalle).map(([k, v]) => (
                  <li key={k} style={{ color: "#555", marginBottom: 5 }}>
                    <strong>{k}:</strong> {v}
                  </li>
                ))}
              </ul>
            )}
            <button
              onClick={() => setModalConfirmacion(false)}
              style={{
                marginTop: 15,
                padding: "12px 30px",
                backgroundColor: "#6f00ff",
                color: "white",
                border: "none",
                borderRadius: 8,
                fontSize: "1rem",
                cursor: "pointer",
              }}
            >
              Continuar
            </button>
          </div>
        </div>
      )}

      <Navar />
    </article>
  );
};

export default Pedidoshome;
