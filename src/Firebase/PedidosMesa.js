// Pedidos activos por mesa — fuente única: Firestore colección `pedidos`.
// Sin localStorage. Cada componente suscribe solo lo que necesita.
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { db } from "./Firebase";

const refMesa = (n) => doc(db, "pedidos", `mesa${n}`);

/**
 * Guarda/actualiza el pedido completo de una mesa en Firestore.
 * @param {string|number} numero - Número de mesa
 * @param {Array}  items       - Array de ítems pedidos
 * @param {Array}  pagados     - IDs de ítems ya pagados
 * @param {Object} pagosPorItem - {[id]: tipoPago}
 * @param {boolean} esNuevo    - true si es el primer pedido de la mesa
 */
export const guardarPedidoMesa = (
  numero,
  items = [],
  pagados = [],
  pagosPorItem = {},
  esNuevo = false,
) => {
  const limpio = JSON.parse(
    JSON.stringify({ items, pagados, pagosPorItem }),
  );
  const data = {
    mesa: String(numero),
    ...limpio,
    actualizadoEn: serverTimestamp(),
  };
  if (esNuevo) data.hora = serverTimestamp();

  return setDoc(refMesa(numero), data, { merge: true }).catch((e) =>
    console.error("❌ Error guardando pedido de mesa:", e),
  );
};

/**
 * Elimina el documento de la mesa en Firestore.
 */
export const eliminarPedidoMesa = (numero) =>
  deleteDoc(refMesa(numero)).catch((e) =>
    console.error("❌ Error eliminando pedido de mesa:", e),
  );

/**
 * Escucha cambios en UN documento de mesa.
 * @param {string|number} numero
 * @param {function} cb - recibe {items, pagados, pagosPorItem} o null si no existe
 * @returns unsubscribe
 */
export const escucharPedidoMesa = (numero, cb) =>
  onSnapshot(
    refMesa(numero),
    (snap) => {
      cb(snap.exists() ? snap.data() : null);
    },
    (e) => console.error("❌ Error escuchando mesa:", e),
  );

/**
 * Escucha TODA la colección `pedidos` (máx 4 docs = muy barato).
 * @param {function} cb - recibe objeto { "mesa1": data, "mesa2": data, ... }
 * @returns unsubscribe
 */
export const escucharTodasLasMesas = (cb) =>
  onSnapshot(
    collection(db, "pedidos"),
    (snap) => {
      const mesas = {};
      snap.docs.forEach((d) => {
        mesas[d.id] = d.data();
      });
      cb(mesas);
    },
    (e) => console.error("❌ Error escuchando pedidos:", e),
  );
