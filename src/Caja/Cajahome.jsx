import React, { useEffect, useState } from "react";
import Navar from "../utilidales/Navar";
import {
  addDoc,
  collection,
  doc,
  getDocs,
  orderBy,
  query,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../Firebase/Firebase";
import { useNavigate } from "react-router-dom";

const USER_EMAIL = "principamorasadmi@moritas.com";
const userDocRef = () => doc(db, "usuarios", USER_EMAIL);

const Cajahome = () => {
  const navigate = useNavigate();

  const [cargando, setCargando] = useState(true);
  const [cargaDOFIN, setcargaDOFIN] = useState(false);

  // Pedidos realizados hoy (leídos de Firebase)
  const [pedidosRealizados, setPedidosRealizados] = useState([]);
  // Compras del día (leídas de Firebase)
  const [compras, setCompras] = useState([]);

  useEffect(() => {
    const cargar = async () => {
      try {
        const hoy = new Date();
        hoy.setHours(0, 0, 0, 0);
        const hoyTimestamp = Timestamp.fromDate(hoy);

        // 🔹 Pedidos de mesa realizados hoy (colección orders)
        const ordersSnap = await getDocs(
          query(
            collection(userDocRef(), "orders"),
            where("createdAt", ">=", hoyTimestamp),
            orderBy("createdAt", "asc"),
          ),
        );

        // Aplanar los ítems de cada orden con su tipoPago
        const items = ordersSnap.docs.flatMap((d) => {
          const data = d.data();
          const pagosPorItem = data.pagosPorItem || {};
          return (data.pedido || []).map((item) => ({
            ...item,
            tipoPago:
              pagosPorItem[item.id] || item.tipoPago || "sin tipo",
          }));
        });
        setPedidosRealizados(items);

        // 🔹 Compras del día
        const hoyStr = hoy.toLocaleDateString("es-EC");
        const comprasSnap = await getDocs(
          query(
            collection(userDocRef(), "ListasDeCompras"),
            where("fecha", "==", hoyStr),
          ),
        );
        const todasCompras = comprasSnap.docs.flatMap(
          (d) => d.data().lista || d.data().compras || [],
        );
        setCompras(todasCompras);
      } catch (e) {
        console.error("❌ Error cargando datos de caja:", e);
      } finally {
        setCargando(false);
      }
    };

    cargar();
  }, []);

  // ✅ Calcular totales
  const totalCompras = compras.reduce(
    (acc, c) => acc + (parseFloat(c.valor || c.costo || 0) || 0),
    0,
  );
  const totalVentas = pedidosRealizados.reduce(
    (acc, p) => acc + (parseFloat(p.precioVenta) || 0),
    0,
  );
  const totalTransferencias = pedidosRealizados
    .filter((p) => p.tipoPago === "transferencia")
    .reduce((acc, p) => acc + (parseFloat(p.precioVenta) || 0), 0);
  const totalEfectivo = pedidosRealizados
    .filter((p) => p.tipoPago === "efectivo")
    .reduce((acc, p) => acc + (parseFloat(p.precioVenta) || 0), 0);
  const totalCaja = totalVentas - totalTransferencias;

  const finalizarDia = async () => {
    setcargaDOFIN(true);

    try {
      const ordersRef = collection(userDocRef(), "fndia");

      const resumen = {
        fecha: new Date().toLocaleDateString("es-EC"),
        timestamp: Timestamp.now(),
        totalVentas,
        totalCompras,
        totalCaja,
        totalTransferencias,
        totalEfectivo,
        listadecomparas: compras,
        pedidoslocal: pedidosRealizados,
      };

      await addDoc(ordersRef, resumen);

      alert("✅ Día finalizado y guardado en Firebase 🚀");

      const mensaje = `✅ *DÍA FINALIZADO*\n\n📅 Fecha: ${new Date().toLocaleDateString("es-EC")}\n\n💰 Total Ventas: $${totalVentas.toFixed(2)}\n🟢 Efectivo: $${totalEfectivo.toFixed(2)}\n🔵 Transferencias: $${totalTransferencias.toFixed(2)}\n💼 Total en Caja: $${totalCaja.toFixed(2)}`;
      const numeroWhatsApp = "593963200325";
      window.open(
        `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensaje)}`,
        "_blank",
      );
    } catch (error) {
      console.error("❌ Error guardando en Firebase:", error);
      alert("Hubo un error al guardar el resumen en Firebase.");
    } finally {
      setcargaDOFIN(false);
      navigate(`/`);
    }
  };

  return (
    <section className="contfllhomecaja">
      <article className="HEDER">
        <img
          className="LOGOIMG"
          src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731124196/Que_esperas_._dqfhgg.png"
          alt=""
        />
      </article>

      {cargando ? (
        <p style={{ textAlign: "center", padding: "2rem" }}>
          ⏳ Cargando datos del día...
        </p>
      ) : (
        <div className="contecajfu">
          <div className="contedatscajas">
            <h2 className="totlcaja">Caja</h2>

            <h3 className="cajahome-subtitle cajahome-total">
              💰 Total de Ventas: ${totalVentas.toFixed(2)}
            </h3>

            <h4 className="cajahome-subtitle cajahome-total">
              🔵 Total por Transferencias: ${totalTransferencias.toFixed(2)}
            </h4>

            <h4 className="cajahome-subtitle cajahome-total">
              🟢 Total en Efectivo: ${totalEfectivo.toFixed(2)}
            </h4>

            <h3 className="cajahome-subtitle cajahome-total caja">
              💼 Total en Caja: ${totalCaja.toFixed(2)}
            </h3>
          </div>

          <ul className="cajahome-pedidos">
            {pedidosRealizados.map((pedido, index) => (
              <li key={index} className="cajahome-pedido-item">
                <strong>{pedido.nombre}</strong> - ${pedido.precioVenta}{" "}
                <em>({pedido.tipoPago || "sin tipo"})</em>
              </li>
            ))}
          </ul>

          {pedidosRealizados.length === 0 && (
            <p className="nopedidos">No hay pedidos realizados hoy.</p>
          )}
        </div>
      )}

      <div>
        {cargaDOFIN ? (
          <p className="cajahomebutton">Procesando...</p>
        ) : (
          <button onClick={finalizarDia} className="cajahomebutton">
            Finalizar día
          </button>
        )}
      </div>

      <Navar />
    </section>
  );
};

export default Cajahome;
