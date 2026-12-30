// Botón y diálogo para importar una comida o dieta de otro usuario con su código: queda como propia.
import { useState, type FormEvent } from 'react';
import { Import } from 'lucide-react';
import { mensajeDeError } from '../hooks/useCarga';
import { Boton } from './ui/Boton';
import { Campo } from './ui/Campo';
import { Dialogo } from './ui/Dialogo';

/** Los códigos tienen 8 caracteres (los genera el backend). */
const LARGO_CODIGO = 8;

interface Props {
  que: 'comida' | 'dieta';
  /** Copia y devuelve el id de la copia. */
  copiar: (codigo: string) => Promise<number>;
  alCopiar: (id: number) => void;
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
      const id = await copiar(codigo.trim().toUpperCase());
      setAbierto(false);
      setCodigo('');
      alCopiar(id);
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
          <Campo
            etiqueta="Código"
            required
            maxLength={LARGO_CODIGO}
            autoComplete="off"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            error={error}
            placeholder="K5MC7VVD"
            className="[&_input]:font-mono [&_input]:tracking-widest [&_input]:uppercase"
          />
        </form>
      </Dialogo>
    </>
  );
}
