// Administración: las dietas de un usuario, solo para mirarlas. Cada una se abre para ver su semana.
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, ChevronDown, ClipboardList, TriangleAlert } from 'lucide-react';
import { dietasServicio, usuariosServicio } from '../../api/servicios';
import { useCarga } from '../../hooks/useCarga';
import { Cargando } from '../../components/ui/Cargando';
import { EncabezadoPagina, EstadoVacio, Insignia, MensajeError, Tarjeta } from '../../components/ui/Tarjeta';
import { formatearFecha, formatearKcal, NOMBRE_DIA } from '../../lib/formato';
import type { DietaResumen } from '../../models';

export function DietasDeUsuarioPage() {
  const idUsuario = Number(useParams().id);
  const usuario = useCarga(async () => (await usuariosServicio.listar()).find((u) => u.id === idUsuario) ?? null, [idUsuario]);
  const dietas = useCarga(() => dietasServicio.listarDeUsuario(idUsuario), [idUsuario]);

  if (usuario.cargando || dietas.cargando) return <Cargando />;
  const error = usuario.error ?? dietas.error;
  if (error) return <MensajeError mensaje={error} onReintentar={() => void Promise.all([usuario.recargar(), dietas.recargar()])} />;
  const nombre = usuario.datos ? `${usuario.datos.nombres} ${usuario.datos.apellido}` : 'Usuario';

  return (
    <>
      <Link
        to="/admin/usuarios"
        className="mb-6 flex w-full items-center gap-2 rounded-xl bg-gris/20 px-4 py-3 text-sm font-medium text-slate-700 ring-1 ring-gris/40 transition hover:bg-gris/35 hover:text-slate-900"
      >
        <ArrowLeft className="size-4" /> Volver a Usuarios
      </Link>
      <EncabezadoPagina titulo={`Dietas de ${nombre}`} descripcion={usuario.datos ? `${usuario.datos.email} · solo para mirar` : 'Solo para mirar'} />
      {dietas.datos?.length === 0 ? (
        <EstadoVacio icono={<ClipboardList className="size-6" />} titulo="Todavía no armó dietas" />
      ) : (
        <div className="space-y-3">
          {dietas.datos?.map((d) => (
            <DietaPlegable key={d.id} idUsuario={idUsuario} dieta={d} />
          ))}
        </div>
      )}
    </>
  );
}

function DietaPlegable({ idUsuario, dieta: d }: { idUsuario: number; dieta: DietaResumen }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <Tarjeta className="overflow-hidden">
      <button type="button" onClick={() => setAbierta((a) => !a)} aria-expanded={abierta} className="group flex w-full items-center gap-3 px-5 py-4 text-left hover:bg-slate-50">
        <ChevronDown className={`size-5 shrink-0 text-slate-400 transition group-hover:text-slate-700 ${abierta ? 'rotate-180' : ''}`} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
            {d.objetivoDieta} {d.seguida && <Insignia tono="verde">La que sigue</Insignia>}
          </span>
          <span className="block text-sm text-slate-500">
            Peso objetivo {d.pesoObjetivo} kg · {d.cantidadComidas} {d.cantidadComidas === 1 ? 'comida' : 'comidas'} en la semana · desde el {formatearFecha(d.fechaCreacion.slice(0, 10))}
            {d.duracionEnDias !== null && ` · ${d.duracionEnDias} días`}
          </span>
        </span>
      </button>
      {abierta && <Semana idUsuario={idUsuario} idDieta={d.id} />}
    </Tarjeta>
  );
}

function Semana({ idUsuario, idDieta }: { idUsuario: number; idDieta: number }) {
  const { datos: dieta, cargando, error, recargar } = useCarga(() => dietasServicio.obtenerDeUsuario(idUsuario, idDieta), [idUsuario, idDieta]);
  if (cargando) return <Cargando />;
  if (error || !dieta) return <MensajeError mensaje={error ?? 'No se encontró la dieta.'} onReintentar={recargar} />;
  return (
    <div className="border-t border-slate-100 px-5 py-4">
      <p className="mb-3 text-sm font-medium text-marca-800">Objetivo: {formatearKcal(dieta.kcalDiarias)} diarias</p>
      <ul className="divide-y divide-slate-100">
        {dieta.semana.map((dia) => (
          <li key={dia.diaSemana} className="grid gap-1 py-2.5 sm:grid-cols-[7rem_1fr_auto] sm:gap-4">
            <span className="font-medium text-slate-900">{NOMBRE_DIA[dia.diaSemana]}</span>
            <span className="text-sm text-slate-600">
              {dia.comidas.length === 0 ? <span className="text-slate-400">Sin comidas</span> : dia.comidas.map((c) => `${c.horario} ${c.nombre}`).join(' · ')}
            </span>
            <span className={`text-sm tabular-nums ${dia.fueraDeMargen ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
              {dia.fueraDeMargen && <TriangleAlert className="mr-1 inline size-4 align-[-3px]" />}
              {formatearKcal(dia.calorias)}
              {dia.fueraDeMargen && dia.comidas.length > 0 && (
                <span className="block text-xs">
                  {dia.diferencia < 0 ? 'Faltan' : 'Sobran'} {formatearKcal(Math.abs(dia.diferencia))}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
