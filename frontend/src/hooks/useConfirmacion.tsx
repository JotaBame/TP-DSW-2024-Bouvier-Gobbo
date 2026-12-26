// Cambios que alteran días ya consumidos: la API responde 409 con un aviso. Este hook lo muestra
// en una ventana y, si el usuario acepta, repite el mismo pedido confirmando (?confirmar=true).
import { useState, type ReactNode } from 'react';
import { ErrorApi } from '../api/cliente';
import { Dialogo } from '../components/ui/Dialogo';

/** Qué pasó con el pedido: se hizo (con su respuesta) o el usuario lo canceló en el aviso. */
export type ResultadoConfirmacion<T> = { cancelado: false; valor: T } | { cancelado: true };

interface Pedido {
  mensaje: string;
  responder: (acepta: boolean) => void;
}

export function useConfirmacion(textoConfirmar = 'Sí, guardar'): {
  conConfirmacion: <T>(accion: (confirmar: boolean) => Promise<T>) => Promise<ResultadoConfirmacion<T>>;
  dialogoConfirmacion: ReactNode;
} {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [cargando, setCargando] = useState(false);

  async function conConfirmacion<T>(accion: (confirmar: boolean) => Promise<T>): Promise<ResultadoConfirmacion<T>> {
    try {
      return { cancelado: false, valor: await accion(false) };
    } catch (e) {
      if (!(e instanceof ErrorApi) || !e.requiereConfirmacion) throw e;
      const acepta = await new Promise<boolean>((responder) => setPedido({ mensaje: e.message, responder }));
      if (!acepta) {
        setPedido(null);
        return { cancelado: true };
      }
      setCargando(true);
      try {
        return { cancelado: false, valor: await accion(true) };
      } finally {
        setCargando(false);
        setPedido(null);
      }
    }
  }

  const dialogoConfirmacion = (
    <Dialogo
      abierto={pedido !== null}
      titulo="Este cambio toca días que ya marcaste"
      textoConfirmar={textoConfirmar}
      cargando={cargando}
      onConfirmar={() => pedido?.responder(true)}
      onCancelar={() => pedido?.responder(false)}
    >
      {pedido?.mensaje}
    </Dialogo>
  );

  return { conConfirmacion, dialogoConfirmacion };
}
