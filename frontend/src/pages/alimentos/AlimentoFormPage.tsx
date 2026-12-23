// Caso de uso "Administrador añade alimentos" (y edita). Los nutrientes son opcionales (0..*),
// por si el alimento se carga con información nutricional incompleta.
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Save, X } from 'lucide-react';
import { alimentosServicio, nutrientesServicio } from '../../api/servicios';
import { useCarga, mensajeDeError } from '../../hooks/useCarga';
import { useAvisos } from '../../components/ui/Avisos';
import { Boton } from '../../components/ui/Boton';
import { Cargando } from '../../components/ui/Cargando';
import { Campo, Casilla, Selector } from '../../components/ui/Campo';
import { EncabezadoPagina, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { erroresPorCampo } from '../../lib/errores';
import { NOMBRE_TIPO, NOMBRE_UNIDAD, textoBase } from '../../lib/formato';
import type { UnidadAlimento } from '../../models';

const UNIDADES: UnidadAlimento[] = ['g', 'ml', 'unidad'];

interface FilaNutriente {
  nutrienteId: number;
  cantidadCada100g: string;
}

export function AlimentoFormPage() {
  const { id } = useParams();
  const esNuevo = id === undefined;
  const navegar = useNavigate();
  const avisar = useAvisos();

  const nutrientes = useCarga(() => nutrientesServicio.listar(), []);
  const alimento = useCarga(() => (esNuevo ? Promise.resolve(null) : alimentosServicio.obtener(Number(id))), [id]);

  const [nombre, setNombre] = useState('');
  const [marca, setMarca] = useState('');
  const [unidadMedida, setUnidadMedida] = useState<UnidadAlimento>('g');
  const [kcalCada100g, setKcal] = useState('');
  const [esVegetariano, setEsVegetariano] = useState(false);
  const [esVegano, setEsVegano] = useState(false);
  const [filas, setFilas] = useState<FilaNutriente[]>([]);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const a = alimento.datos;
    if (!a) return;
    setNombre(a.nombre);
    setMarca(a.marca);
    setUnidadMedida(a.unidadMedida);
    setKcal(String(a.kcalCada100g));
    setEsVegetariano(a.esVegetariano);
    setEsVegano(a.esVegano);
    setFilas(a.nutrientes.map((n) => ({ nutrienteId: n.id, cantidadCada100g: String(n.cantidadCada100g) })));
  }, [alimento.datos]);

  const libres = (nutrientes.datos ?? []).filter((n) => !filas.some((f) => f.nutrienteId === n.id));

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setErrores({});
    setGuardando(true);
    const datos = {
      nombre,
      marca,
      unidadMedida,
      kcalCada100g: Number(kcalCada100g),
      esVegetariano: esVegetariano || esVegano,
      esVegano,
      nutrientes: filas.map((f) => ({ nutrienteId: f.nutrienteId, cantidadCada100g: Number(f.cantidadCada100g) })),
    };
    try {
      if (esNuevo) await alimentosServicio.crear(datos);
      else await alimentosServicio.modificar(Number(id), datos);
      avisar('exito', esNuevo ? 'Alimento creado.' : 'Alimento guardado.');
      navegar('/alimentos');
    } catch (err) {
      setErrores(erroresPorCampo(err));
      avisar('error', mensajeDeError(err));
    } finally {
      setGuardando(false);
    }
  }

  if (nutrientes.cargando || alimento.cargando) return <Cargando />;
  const error = nutrientes.error ?? alimento.error;
  if (error) return <MensajeError mensaje={error} onReintentar={() => (nutrientes.error ? nutrientes.recargar() : alimento.recargar())} />;
  const base = textoBase(unidadMedida);
  const porId = new Map((nutrientes.datos ?? []).map((n) => [n.id, n]));

  return (
    <>
      <Link to="/alimentos" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> Alimentos
      </Link>
      <EncabezadoPagina titulo={esNuevo ? 'Nuevo alimento' : 'Editar alimento'} />

      <form onSubmit={guardar} className="grid gap-6 lg:grid-cols-2">
        <Tarjeta className="space-y-4 p-5">
          <Campo etiqueta="Nombre" required maxLength={100} value={nombre} onChange={(e) => setNombre(e.target.value)} error={errores.nombre} />
          <Campo etiqueta="Marca" required maxLength={80} value={marca} onChange={(e) => setMarca(e.target.value)} error={errores.marca} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Selector etiqueta="Se mide en" value={unidadMedida} onChange={(e) => setUnidadMedida(e.target.value as UnidadAlimento)} error={errores.unidadMedida}>
              {UNIDADES.map((u) => (
                <option key={u} value={u}>
                  {NOMBRE_UNIDAD[u]}
                </option>
              ))}
            </Selector>
            <Campo etiqueta={`Calorías ${base}`} type="number" inputMode="numeric" required min="0" max="10000" step="1" value={kcalCada100g} onChange={(e) => setKcal(e.target.value)} error={errores.kcalCada100g} />
          </div>
          <div className="flex gap-6">
            <Casilla etiqueta="Vegano" checked={esVegano} onChange={(e) => setEsVegano(e.target.checked)} />
            <Casilla etiqueta="Vegetariano" checked={esVegetariano || esVegano} disabled={esVegano} onChange={(e) => setEsVegetariano(e.target.checked)} />
          </div>
          {errores.esVegetariano && <p className="text-sm text-rose-600">{errores.esVegetariano}</p>}
        </Tarjeta>

        <Tarjeta className="p-5">
          <h2 className="font-medium text-slate-900">Nutrientes {base}</h2>
          <p className="mb-4 text-sm text-slate-500">Opcional: cargá los que tengas.</p>
          {errores.nutrientes && <p className="mb-3 text-sm text-rose-600">{errores.nutrientes}</p>}
          <ul className="space-y-2">
            {filas.map((f, i) => {
              const n = porId.get(f.nutrienteId);
              return (
                <li key={f.nutrienteId} className="flex items-center gap-3">
                  <span className="flex-1 text-sm text-slate-700">
                    {n?.nombre} <span className="text-xs text-slate-400">{n && NOMBRE_TIPO[n.tipo]}</span>
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    aria-label={`Cantidad de ${n?.nombre ?? 'nutriente'}`}
                    value={f.cantidadCada100g}
                    onChange={(e) => setFilas(filas.map((x, j) => (j === i ? { ...x, cantidadCada100g: e.target.value } : x)))}
                    className="h-9 w-24 rounded-lg border border-slate-200 px-2 text-right text-sm tabular-nums"
                  />
                  <span className="w-10 text-sm text-slate-500">{n?.unidadMedida}</span>
                  <button type="button" onClick={() => setFilas(filas.filter((_, j) => j !== i))} aria-label={`Sacar ${n?.nombre ?? 'nutriente'}`} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600">
                    <X className="size-4" />
                  </button>
                </li>
              );
            })}
          </ul>
          {libres.length > 0 && (
            <div className="mt-4">
              <select
                aria-label="Nutriente para agregar"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) setFilas([...filas, { nutrienteId: Number(e.target.value), cantidadCada100g: '0' }]);
                  e.target.value = '';
                }}
                className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm"
              >
                <option value="">Agregar un nutriente…</option>
                {libres.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.nombre} ({n.unidadMedida})
                  </option>
                ))}
              </select>
            </div>
          )}
        </Tarjeta>

        <div className="flex justify-end lg:col-span-2">
          <Boton type="submit" cargando={guardando} icono={<Save className="size-4" />}>
            {esNuevo ? 'Crear alimento' : 'Guardar cambios'}
          </Boton>
        </div>
      </form>
    </>
  );
}
