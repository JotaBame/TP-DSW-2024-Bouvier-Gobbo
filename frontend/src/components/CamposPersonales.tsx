// Campos de datos personales, compartidos por el registro, el perfil y el alta de usuarios.
// Recibe los valores (input property) y avisa cada cambio con onCambio (output property).
import { Campo, Selector } from './ui/Campo';
import { NOMBRE_ACTIVIDAD, NOMBRE_SEXO } from '../lib/formato';
import type { DatosPersonales, NivelActividad, Sexo } from '../models';

export interface FormPersonal {
  nombres: string;
  apellido: string;
  sexo: Sexo | '';
  nivelActividad: NivelActividad | '';
  peso: string;
  altura: string;
  fechaNacimiento: string;
}

export const FORM_PERSONAL_VACIO: FormPersonal = {
  nombres: '',
  apellido: '',
  sexo: '',
  nivelActividad: '',
  peso: '',
  altura: '',
  fechaNacimiento: '',
};

export function formDesdeDatos(d: DatosPersonales): FormPersonal {
  return { ...d, peso: String(d.peso), altura: String(d.altura) };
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
    fechaNacimiento: f.fechaNacimiento,
  };
}

interface Props {
  valores: FormPersonal;
  onCambio: (valores: FormPersonal) => void;
  errores?: Record<string, string>;
}

export function CamposPersonales({ valores, onCambio, errores = {} }: Props) {
  const cambiar = (campo: keyof FormPersonal) => (e: { target: { value: string } }) => onCambio({ ...valores, [campo]: e.target.value });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo etiqueta="Nombres" required value={valores.nombres} onChange={cambiar('nombres')} error={errores.nombres} autoComplete="given-name" />
      <Campo etiqueta="Apellido" required value={valores.apellido} onChange={cambiar('apellido')} error={errores.apellido} autoComplete="family-name" />
      <Selector etiqueta="Sexo" required value={valores.sexo} onChange={cambiar('sexo')} error={errores.sexo} ayuda="Se usa para estimar tus calorías diarias.">
        <option value="" disabled>
          Elegí una opción
        </option>
        {Object.entries(NOMBRE_SEXO).map(([valor, texto]) => (
          <option key={valor} value={valor}>
            {texto}
          </option>
        ))}
      </Selector>
      <Campo etiqueta="Fecha de nacimiento" type="date" required value={valores.fechaNacimiento} onChange={cambiar('fechaNacimiento')} error={errores.fechaNacimiento} />
      <Campo etiqueta="Peso (kg)" type="number" inputMode="decimal" step="0.1" min="1" required value={valores.peso} onChange={cambiar('peso')} error={errores.peso} />
      <Campo etiqueta="Altura (cm)" type="number" inputMode="numeric" step="1" min="50" required value={valores.altura} onChange={cambiar('altura')} error={errores.altura} />
      <Selector etiqueta="Actividad física" required value={valores.nivelActividad} onChange={cambiar('nivelActividad')} error={errores.nivelActividad} className="sm:col-span-2">
        <option value="" disabled>
          Elegí una opción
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
