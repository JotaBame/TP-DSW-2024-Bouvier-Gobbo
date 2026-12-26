// Ventana de confirmación. onConfirmar y onCancelar son output properties.
import { useEffect, useRef, type ReactNode } from 'react';
import { Boton } from './Boton';

interface Props {
  abierto: boolean;
  titulo: string;
  children?: ReactNode;
  textoConfirmar?: string;
  peligroso?: boolean;
  cargando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function Dialogo({ abierto, titulo, children, textoConfirmar = 'Confirmar', peligroso, cargando, onConfirmar, onCancelar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    // jsdom (los tests) no tiene showModal: ahí se abre con el atributo.
    if (abierto && !dialogo.open) {
      if (typeof dialogo.showModal === 'function') dialogo.showModal();
      else dialogo.setAttribute('open', '');
    }
    if (!abierto && dialogo.open) {
      if (typeof dialogo.close === 'function') dialogo.close();
      else dialogo.removeAttribute('open');
    }
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancelar();
      }}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-tarjeta bg-white p-0 shadow-2xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <h2 className="text-lg font-semibold text-slate-900">{titulo}</h2>
        {children && <div className="mt-2 text-sm text-slate-600">{children}</div>}
      </div>
      <div className="flex justify-end gap-2 rounded-b-tarjeta bg-slate-50 px-6 py-4">
        <Boton variante="secundario" onClick={onCancelar} disabled={cargando}>
          Cancelar
        </Boton>
        <Boton variante={peligroso ? 'peligro' : 'primario'} onClick={onConfirmar} cargando={cargando}>
          {textoConfirmar}
        </Boton>
      </div>
    </dialog>
  );
}
