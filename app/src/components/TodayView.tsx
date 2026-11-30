import { useEffect, useState } from 'preact/hooks'
import type { ResetItem, ShopPlan, StageValue, TodayItem } from '../engine'
import { formatCountdown, formatDate } from '../data'
import { Section } from './ui'

const KEY = 'dbl-asistente/hoy-v1'

type Done = { date: string; keys: string[] }

function loadDone(): Done {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { date: '', keys: [] }
    return JSON.parse(raw) as Done
  } catch {
    return { date: '', keys: [] }
  }
}

export function TodayView({
  items,
  resets,
  stages,
  shops,
  onGo
}: {
  items: TodayItem[]
  resets: { today: ResetItem[]; week: ResetItem[] }
  stages: StageValue[]
  shops: ShopPlan[]
  onGo: (tab: 'actos' | 'misiones') => void
}) {
  const [done, setDone] = useState<Done>(() => loadDone())

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    if (done.date !== today) {
      setDone({ date: today, keys: [] })
    }
  }, [done.date])

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(done))
  }, [done])

  function toggle(key: string) {
    setDone((prev) => ({
      date: prev.date || new Date().toISOString().slice(0, 10),
      keys: prev.keys.includes(key) ? prev.keys.filter((k) => k !== key) : [...prev.keys, key]
    }))
  }

  const pending = items.filter((item) => !done.keys.includes(item.key))

  return (
    <div class="space-y-8">
      <Section
        title="Plan de hoy"
        subtitle={`${pending.length} de ${items.length} pendientes · ordenado por urgencia y tiempo`}
        action={
          <div class="flex gap-2">
            <button class="btn btn-sm" onClick={() => onGo('actos')}>
              Actos
            </button>
            <button class="btn btn-sm" onClick={() => onGo('misiones')}>
              Misiones
            </button>
          </div>
        }
      >
        {items.length ? (
          <div class="space-y-2">
            {items.map((item) => {
              const checked = done.keys.includes(item.key)
              return (
                <article
                  class={`card p-3 flex items-start gap-3 ${checked ? 'opacity-50' : ''}`}
                  key={item.key}
                >
                  <input
                    type="checkbox"
                    class="mt-1 h-4 w-4 accent-[var(--color-gold)]"
                    checked={checked}
                    onChange={() => toggle(item.key)}
                  />
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span
                        class={
                          item.urgency === 'alta'
                            ? 'chip chip-fire'
                            : item.urgency === 'media'
                              ? 'chip chip-gold'
                              : 'chip chip-muted'
                        }
                      >
                        {item.urgency.toUpperCase()}
                      </span>
                      <span class="chip chip-muted">{item.kind}</span>
                      {item.endsIn != null ? (
                        <span class="chip chip-muted">en {formatCountdown(item.endsIn)}</span>
                      ) : null}
                    </div>
                    <h3 class={`font-bold text-sm mt-1 ${checked ? 'line-through' : ''}`}>{item.title}</h3>
                    <p class="text-xs text-muted mt-0.5">{item.detail}</p>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div class="card p-6 text-center text-sm text-muted">No hay prioridades urgentes ahora mismo. 🎉</div>
        )}
      </Section>

      <Section title="Resets" subtitle="Lo que caduca hoy y esta semana">
        <div class="grid gap-3 md:grid-cols-2">
          <div class="card p-4">
            <h3 class="text-sm font-extrabold uppercase tracking-wide text-fire">Hoy</h3>
            {resets.today.length ? (
              <ul class="mt-2 space-y-1">
                {resets.today.map((item) => (
                  <li class="text-sm flex justify-between gap-2" key={item.key}>
                    <span class="truncate">{item.title}</span>
                    <span class="text-muted text-xs whitespace-nowrap">
                      {formatCountdown(item.when - Date.now())}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p class="text-xs text-muted mt-2">Nada caduca hoy.</p>
            )}
          </div>
          <div class="card p-4">
            <h3 class="text-sm font-extrabold uppercase tracking-wide text-gold">Esta semana</h3>
            {resets.week.length ? (
              <ul class="mt-2 space-y-1">
                {resets.week.slice(0, 10).map((item) => (
                  <li class="text-sm flex justify-between gap-2" key={item.key}>
                    <span class="truncate">{item.title}</span>
                    <span class="text-muted text-xs whitespace-nowrap">
                      {formatDate(item.when / 1000)} · {formatCountdown(item.when - Date.now())}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p class="text-xs text-muted mt-2">Nada caduca esta semana.</p>
            )}
          </div>
        </div>
      </Section>

      <Section title="Mejor energía" subtitle="Etapas activas por valor de recompensa respecto a la energía">
        {stages.length ? (
          <div class="space-y-2">
            {stages.map((stage) => (
              <article class="card p-3 flex items-center justify-between gap-3" key={`${stage.eventId}-${stage.stageName}`}>
                <div class="min-w-0">
                  <p class="text-sm font-semibold truncate">{stage.stageName}</p>
                  <p class="text-xs text-muted truncate">{stage.eventName}</p>
                </div>
                <div class="flex items-center gap-2">
                  <span class="chip chip-muted">{stage.stamina} energía</span>
                  <span class="chip chip-gold" title="Valor estimado por energía">
                    {stage.perEnergy.toFixed(1)}/energía
                  </span>
                  <a
                    class="btn btn-sm"
                    href={`https://es.dblegends.net/event/${stage.eventId}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Ver
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div class="card p-6 text-center text-sm text-muted">Sin etapas con drops valorables.</div>
        )}
      </Section>

      <Section title="Tienda" subtitle="Prioridad de compra según el tipo de tienda">
        {shops.length ? (
          <div class="space-y-2">
            {shops.slice(0, 12).map(({ shop, priority, reason }) => (
              <article class="card p-3 flex items-center justify-between gap-3" key={shop.id}>
                <div class="min-w-0">
                  <p class="text-sm font-semibold truncate">{shop.name}</p>
                  <p class="text-xs text-muted truncate">
                    {shop.currency.join(' · ') || 'Moneda del juego'} · {shop.items} objetos
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <span
                    class={
                      priority === 'alta' ? 'chip chip-gold' : priority === 'media' ? 'chip' : 'chip chip-muted'
                    }
                  >
                    {priority.toUpperCase()}
                  </span>
                  <span class="text-[0.65rem] text-muted max-w-[140px] truncate" title={reason}>
                    {reason}
                  </span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div class="card p-6 text-center text-sm text-muted">No hay tiendas activas en los datos.</div>
        )}
      </Section>
    </div>
  )
}
