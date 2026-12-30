// Botón y diálogo para importar una comida o dieta de otro usuario con su código: queda como propia.
import { useState, type FormEvent } from 'react';
import { Import } from 'lucide-react';
import { mensajeDeError } from '../hooks/useCarga';
import { Boton } from './ui/Boton';
import { AreaTexto } from './ui/Campo';
import { Dialogo } from './ui/Dialogo';

/**
 * El código lleva adentro la comida o la dieta entera: tiene cientos de caracteres y distingue
 * mayúsculas. Este tope solo evita pegar cualquier cosa enorme por error.
 */
const LARGO_MAXIMO_CODIGO = 20000;

interface Props {
  que: 'comida' | 'dieta';
  /** Importa y devuelve el id de la copia y, si hay, un mensaje (alimentos que no se pudieron copiar). */
  copiar: (codigo: string) => Promise<{ id: number; mensaje?: string }>;
  alCopiar: (id: number, mensaje?: string) => void;
}

export function CopiarPorCodigo({ que, copiar, alCopiar }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string>();
  const [copiando, setCopiando] = useState(false);

  async function enviar(e?: FormEvent) {
    e?.preventDefault();
    setCopiando(true);
    setError(undefined);
    try {
      // Sin espacios ni saltos de línea que se cuelen al pegar. No se pasa a mayúsculas: las distingue.
      const { id, mensaje } = await copiar(codigo.replace(/\s+/g, ''));
      setAbierto(false);
      setCodigo('');
      alCopiar(id, mensaje);
    } catch (err) {
      setError(mensajeDeError(err));
    } finally {
      setCopiando(false);
    }
  }

  return (
    <>
      <Boton variante="secundario" icono={<Import className="size-4" />} onClick={() => setAbierto(true)}>
        Importar {que}
      </Boton>
      <Dialogo
        abierto={abierto}
        titulo={`Importar una ${que}`}
        textoConfirmar="Importar"
        cargando={copiando}
        onConfirmar={() => void enviar()}
        onCancelar={() => {
          setAbierto(false);
          setError(undefined);
        }}
      >
        <form onSubmit={enviar} className="space-y-3">
          <p>
            {que === 'dieta'
              ? 'Pegá el código y la dieta queda como tuya, con todas sus comidas. Después la podés cambiar sin tocar la original.'
              : 'Pegá el código y la comida queda como tuya. Después la podés cambiar sin tocar la original.'}
          </p>
          <AreaTexto
            etiqueta="Código"
            required
            rows={4}
            maxLength={LARGO_MAXIMO_CODIGO}
            autoComplete="off"
            spellCheck={false}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            error={error}
            placeholder={que === 'dieta' ? 'D1.…' : 'C1.…'}
            className="[&_textarea]:font-mono [&_textarea]:text-xs [&_textarea]:break-all"
          />
        </form>
      </Dialogo>
    </>
  );
}
