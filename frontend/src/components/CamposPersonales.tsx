// Campos de datos personales, compartidos por el registro, el perfil y el alta de usuarios.
// Recibe los valores (input property) y avisa cada cambio con onCambio (output property).
import { Campo, Selector } from './ui/Campo';
import { NOMBRE_ACTIVIDAD, NOMBRE_SEXO, fechaVisibleAIso, isoAFechaVisible } from '../lib/formato';
import type { DatosPersonales, NivelActividad, Sexo } from '../models';

export interface FormPersonal {
  nombres: string;
  apellido: string;
  sexo: Sexo | '';
  nivelActividad: NivelActividad | '';
  peso: string;
  altura: string;
  /** Como la ve y la escribe el usuario: DD/MM/AAAA. */
  fechaNacimiento: string;
}

/** Peso mínimo y máximo en kg (igual que en el backend). */
export const PESO_MINIMO = 20;
export const PESO_MAXIMO = 500;

export const FORM_PERSONAL_VACIO: FormPersonal = {
  nombres: '',
  apellido: '',
  sexo: '',
  nivelActividad: '',
  peso: '',
  altura: '',
  fechaNacimiento: '',
};

/** El peso puede venir vacío (null) si todavía no hay ninguno en el historial. */
export function formDesdeDatos(d: Omit<DatosPersonales, 'peso'> & { peso: number | null }): FormPersonal {
  return { ...d, peso: d.peso === null ? '' : String(d.peso), altura: String(d.altura), fechaNacimiento: isoAFechaVisible(d.fechaNacimiento) };
}

/** Pasa el formulario a los tipos que espera la API. */
export function datosDesdeForm(f: FormPersonal): DatosPersonales {
  return {
    nombres: f.nombres.trim(),
    apellido: f.apellido.trim(),
    sexo: f.sexo as Sexo,
    nivelActividad: f.nivelActividad as NivelActividad,
    peso: Number(f.peso),
    altura: Number(f.altura),
    // Si no es una fecha válida se manda tal cual y la API responde con el error del campo.
    fechaNacimiento: fechaVisibleAIso(f.fechaNacimiento) ?? f.fechaNacimiento,
  };
}

interface Props {
  valores: FormPersonal;
  onCambio: (valores: FormPersonal) => void;
  errores?: Record<string, string>;
  /**
   * Sin el peso: en el perfil el peso se carga aparte, en su gráfico, porque cada peso
   * que se manda queda en el historial.
   */
  sinPeso?: boolean;
}

/** Arma la fecha mientras se escribe: solo números, con las barras puestas solas ("16102003" → "16/10/2003"). */
export function conBarras(texto: string): string {
  const numeros = texto.replace(/\D/g, '').slice(0, 8);
  if (numeros.length <= 2) return numeros;
  if (numeros.length <= 4) return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
  return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
}

export function CamposPersonales({ valores, onCambio, errores = {}, sinPeso = false }: Props) {
  const cambiar = (campo: keyof FormPersonal) => (e: { target: { value: string } }) => onCambio({ ...valores, [campo]: e.target.value });
  // Seis columnas: nombre y apellido, sexo y fecha de a dos; peso, altura y actividad de a tres.
  const ancho = sinPeso ? 'sm:col-span-3' : 'sm:col-span-2';
  return (
    <div className="grid gap-4 sm:grid-cols-6">
      <Campo etiqueta="Nombres" required value={valores.nombres} onChange={cambiar('nombres')} error={errores.nombres} autoComplete="given-name" className="sm:col-span-3" />
      <Campo etiqueta="Apellido" required value={valores.apellido} onChange={cambiar('apellido')} error={errores.apellido} autoComplete="family-name" className="sm:col-span-3" />
      <Selector etiqueta="Sexo" required value={valores.sexo} onChange={cambiar('sexo')} error={errores.sexo} className="sm:col-span-3">
        <option value="" disabled>
          Elegí una opción
        </option>
        {Object.entries(NOMBRE_SEXO).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </Selector>
      <Campo
        etiqueta="Fecha de nacimiento"
        aclaracion="(Día/Mes/Año)"
        inputMode="numeric"
        autoComplete="bday"
        required
        pattern="\d{1,2}/\d{1,2}/\d{4}"
        title="Día/Mes/Año"
        maxLength={10}
        value={valores.fechaNacimiento}
        onChange={(e) => onCambio({ ...valores, fechaNacimiento: conBarras(e.target.value) })}
        error={errores.fechaNacimiento}
        className="sm:col-span-3"
      />
      {!sinPeso && (
        <Campo etiqueta="Peso" sufijo="kg" type="number" inputMode="decimal" step="0.1" min={PESO_MINIMO} max={PESO_MAXIMO} required value={valores.peso} onChange={cambiar('peso')} error={errores.peso} className={ancho} />
      )}
      <Campo etiqueta="Altura" sufijo="cm" type="number" inputMode="numeric" step="1" min="50" required value={valores.altura} onChange={cambiar('altura')} error={errores.altura} className={ancho} />
      <Selector etiqueta="Actividad física" required value={valores.nivelActividad} onChange={cambiar('nivelActividad')} error={errores.nivelActividad} className={ancho}>
        <option value="" disabled>
          Elegí
        </option>
        {Object.entries(NOMBRE_ACTIVIDAD).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </Selector>
    </div>
  );
}
