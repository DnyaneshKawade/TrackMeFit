import { useEffect, useState } from 'react'
import { CoachGuide } from './guide/CoachGuide'
import { DropRadar } from './DropRadar'
import type { Activity } from '../engine/dropRisk'
import type { FoodFinder } from '../food/finder'
import { sortByAttention, type ClientAttention } from '../engine/attention'
import { localDate } from '../log/types'
import type { ChatStore } from './chat'
import { PlanEditor } from '../training/PlanEditor'
import type { Plan, WorkoutStore } from '../training/types'
import { ClientView, type ClientStores } from './ClientView'
import { CoachSteps } from './CoachSteps'
import { CoachToday } from './CoachToday'
import { AutoMessages } from './AutoMessages'
import { PaySettingsForm } from './Payments'
import { CoachGroupBoard } from './GroupBoard'
import { inviteMessage, showCode, type ClientRow, type CoachStore, type Invite, type LinkEnd } from './store'
import '../log/log.css'
import '../progress/progress.css'
import { Skeleton } from '../ui/Skeleton'

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

/** The coach's Clients tab: invite with a code (T-026a), see clients sorted by
 * who needs attention with the reasons (T-026b), end a link. */
export function Clients({
  store,
  storesFor,
  coachId = '',
  today = localDate(),
  chat,
  templates,
  loadFoods,
}: {
  store: CoachStore
  /** A client's stores, to open them (T-026c). */
  storesFor?: (clientId: string) => ClientStores
  coachId?: string
  today?: string
  /** Messages with clients, and unread counts on the list (T-026f). */
  chat?: ChatStore
  /** The coach's program templates (T-026g). */
  templates?: WorkoutStore
  /** Food search for client meal plans (T-078). */
  loadFoods?: () => Promise<FoodFinder>
}) {
  const [clients, setClients] = useState<ClientAttention<ClientRow>[] | null>(null)
  const [open, setOpen] = useState<{ item: ClientAttention<ClientRow>; stores: ClientStores } | null>(null)
  const [invite, setInvite] = useState<Invite | null>(null)
  const [copied, setCopied] = useState(false)
  const [ending, setEnding] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [unread, setUnread] = useState<Map<string, number>>(new Map())
  const [programs, setPrograms] = useState<Plan[] | null>(null)
  const [limit, setLimit] = useState<number | null>(null)
  const [editingProgram, setEditingProgram] = useState<Plan | null>(null)
  // Links the client or the app ended in the last 30 days (T-094).
  const [ends, setEnds] = useState<LinkEnd[]>([])
  // Codes that still work (T-095).
  const [codes, setCodes] = useState<Invite[]>([])
  // Clients with a check-in waiting for a reply, for the review queue (T-293).
  const [waiting, setWaiting] = useState<Set<string>>(new Set())
  // Four weeks of activity per client, for the drop-off radar (T-294).
  const [activity, setActivity] = useState<Map<string, Activity>>(new Map())
  const [guide, setGuide] = useState(false)
  const loadCodes = () => store.invites().then(setCodes, () => undefined)

  useEffect(() => {
    store.clients(today).then(
      (rows) => setClients(sortByAttention(rows, today)),
      () => {
        setClients([])
        setError('Couldn’t load your clients. Check your connection.')
      },
    )
  }, [store, today])

  useEffect(() => {
    store.clientLimit().then(setLimit, () => undefined)
    store.recentEnds().then((list) => setEnds(list.filter((e) => e.by !== 'me')), () => undefined)
    void loadCodes()
  }, [store]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    templates?.plans().then(setPrograms, () => {
      setPrograms([])
      setError('Couldn’t load your program templates. Check your connection.')
    })
  }, [templates])

  const saveProgram = async (p: Plan) => {
    await templates!.savePlan(p)
    setPrograms(await templates!.plans())
    setEditingProgram(null)
  }

  const deleteProgram = async (id: string) => {
    await templates!.deletePlan(id)
    setPrograms(await templates!.plans())
    setEditingProgram(null)
  }

  // Asked again when the coach comes back from a client's page.
  useEffect(() => {
    if (!clients?.length || open || !store.openCheckIns) return
    store.openCheckIns(clients.map((c) => c.client.clientId), today).then(setWaiting, () => undefined)
  }, [clients, open, store, today])

  useEffect(() => {
    if (!clients?.length || !store.activity) return
    store.activity(today).then(setActivity, () => undefined)
  }, [clients, store, today])

  const queue = (clients ?? []).filter((c) => waiting.has(c.client.clientId))
  const openItem = (item: ClientAttention<ClientRow>) => storesFor && setOpen({ item, stores: storesFor(item.client.clientId) })
  const nextAfter = (id: string) => {
    const next = queue.find((c) => c.client.clientId !== id)
    if (!next) return undefined
    return {
      name: next.client.name.split(' ')[0],
      go: () => {
        setWaiting((w) => {
          const s = new Set(w)
          s.delete(id)
          return s
        })
        openItem(next)
      },
    }
  }

  // Counted again when the coach comes back from a client's page.
  useEffect(() => {
    if (chat && !open) chat.unread().then(setUnread, () => undefined)
  }, [chat, open])

  const makeInvite = async () => {
    setError(null)
    setCopied(false)
    try {
      setInvite(await store.createInvite())
      void loadCodes()
    } catch (err) {
      setError(
        /client limit reached/i.test(String((err as Error)?.message))
          ? `You have ${clients?.length ?? limit} clients, the most allowed now. End a link to invite someone new.`
          : 'Couldn’t make a code. Check your connection.',
      )
    }
  }

  const copy = async () => {
    if (!invite) return
    try {
      await navigator.clipboard.writeText(showCode(invite.code))
      setCopied(true)
    } catch {
      setError('Couldn’t copy. Select the code and copy it.')
    }
  }

  const end = async (c: ClientRow) => {
    try {
      await store.end(c.linkId)
      setClients((list) => list?.filter((x) => x.client.linkId !== c.linkId) ?? null)
      setEnding(null)
    } catch {
      setError('Couldn’t end the link. Check your connection.')
    }
  }

  if (open)
    return (
      <ClientView
        key={open.item.client.linkId}
        client={open.item.client}
        flags={open.item.flags}
        stores={open.stores}
        coachStore={store}
        coachId={coachId}
        today={today}
        chat={chat}
        programs={programs ?? []}
        loadFoods={loadFoods}
        onBack={() => setOpen(null)}
        nextCheckIn={nextAfter(open.item.client.clientId)}
      />
    )

  if (guide) return <CoachGuide onBack={() => setGuide(false)} />

  if (editingProgram)
    return (
      <main className="log">
        <PlanEditor
          initial={editingProgram}
          onSave={saveProgram}
          onDelete={editingProgram.id ? () => deleteProgram(editingProgram.id!) : undefined}
          onClose={() => setEditingProgram(null)}
        />
      </main>
    )

  return (
    <main className="log progress clients">
      <h2 className="sr-only">Clients</h2>
      {clients && clients.length > 0 && (
        // Two number tiles first, like template page 21.
        <div className="stat-tiles">
          <div className="tile tile-cyan" role="status" aria-label="Clients">
            <span className="tile-k">Clients</span>
            <strong className="tile-big">{clients.length}</strong>
          </div>
          <div className="tile tile-amber" role="status" aria-label="Need you">
            <span className="tile-k">Need you</span>
            <strong className="tile-big">{clients.filter((c) => c.flags.length).length}</strong>
            <span className="tile-k">look at these first</span>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="link guide-link" onClick={() => setGuide(true)}>Coach guide: what the research says</button>
      {queue.length > 0 && storesFor && (
        <section className="tile tile-blue check-queue" aria-label="Check-ins to answer">
          <span className="tile-k">Check-ins to answer</span>
          <strong className="tile-big">{queue.length}</strong>
          <p className="muted">Each reply is drafted for you. Read, change, send.</p>
          <button className="primary" onClick={() => openItem(queue[0])}>
            Start with {queue[0].client.name.split(' ')[0]}
          </button>
        </section>
      )}
      {clients && clients.length > 0 && (
        <DropRadar clients={clients} activity={activity} today={today} chat={chat} onOpen={storesFor ? openItem : undefined} />
      )}
      {clients && clients.length > 0 && chat && (
        <CoachToday clients={clients} chat={chat} onOpen={storesFor ? (item) => setOpen({ item, stores: storesFor(item.client.clientId) }) : undefined} />
      )}
      <section aria-label="Your clients">
        <h3>Your clients{clients && limit ? ` (${clients.length} of ${limit})` : clients?.length ? ` (${clients.length})` : ''}</h3>
        {clients === null ? (
          <Skeleton cards={1} lines={1} />
        ) : !clients.length ? (
          <>
            <p className="muted">No clients yet. Send a code to someone you coach.</p>
            <CoachSteps states={['done', 'done', 'now']} />
          </>
        ) : (
          <>
            <p className="muted">Clients who need you most come first.</p>
            {storesFor && <p className="muted">Tap Open to set targets, plans and more.</p>}
            <ul className="client-list">
              {clients.map((item) => {
                const { client: c, flags } = item
                return (
                  <li key={c.linkId} aria-label={c.name}>
                    <div className="client-head">
                      {storesFor ? (
                        <button className="link client-name" onClick={() => setOpen({ item, stores: storesFor(c.clientId) })}>
                          {c.name}
                        </button>
                      ) : (
                        <strong>{c.name}</strong>
                      )}
                      {ending === c.linkId ? (
                        <span className="actions">
                          <button className="link" onClick={() => void end(c)}>Yes, end</button>
                          <button className="link" onClick={() => setEnding(null)}>Cancel</button>
                        </span>
                      ) : (
                        <span className="actions">
                          {storesFor && (
                            <button className="open-client" aria-label={`Open ${c.name}`} onClick={() => setOpen({ item, stores: storesFor(c.clientId) })}>
                              Open
                            </button>
                          )}
                          <button className="link" aria-label={`End link with ${c.name}`} onClick={() => setEnding(c.linkId)}>End</button>
                        </span>
                      )}
                    </div>
                    {(unread.get(c.linkId) ?? 0) > 0 && (
                      <p className="unread">{unread.get(c.linkId) === 1 ? '1 new message' : `${unread.get(c.linkId)} new messages`}</p>
                    )}
                    {flags.length ? (
                      <ul className="flags">
                        {flags.map((f) => (
                          <li key={f.reason}>{f.reason}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="muted on-track">On track this week.</p>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>
      {clients && clients.length > 0 && <AutoMessages store={store} />}
      {clients && clients.length > 0 && <CoachGroupBoard store={store} />}
      {clients && clients.length > 0 && <PaySettingsForm store={store} />}
      <section aria-label="Invite a client">
        <button className="primary" onClick={() => void makeInvite()}>Invite a client</button>
        {invite && (
          <div className="invite">
            <p>
              Code: <strong className="code">{showCode(invite.code)}</strong>
            </p>
            <p className="muted">It works once, until {day(invite.expiresAt)}. Your client enters it under Your coach on the Progress tab.</p>
            <div className="actions">
              <a className="link" href={`https://wa.me/?text=${encodeURIComponent(inviteMessage(invite.code))}`} target="_blank" rel="noreferrer">
                Share on WhatsApp
              </a>
              <button className="link" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy code'}</button>
            </div>
          </div>
        )}
        {codes.length > 0 && (
          <div className="open-codes">
            <h4>Codes not used yet</h4>
            <ul className="weigh-list" aria-label="Codes not used yet">
              {codes.map((c) => (
                <li key={c.code}>
                  <strong className="code">{showCode(c.code)}</strong>
                  <span className="muted">Works until {day(c.expiresAt)}</span>
                  <button
                    className="link"
                    aria-label={`Cancel code ${showCode(c.code)}`}
                    onClick={async () => {
                      try {
                        await store.cancelInvite(c.code)
                        if (invite?.code === c.code) setInvite(null)
                        await loadCodes()
                      } catch {
                        setError('Couldn’t cancel the code. Check your connection.')
                      }
                    }}
                  >
                    Cancel
                  </button>
                </li>
              ))}
            </ul>
            <p className="muted">A used code leaves this list. The person then shows under Your clients.</p>
          </div>
        )}
      </section>
      {ends.length > 0 && (
        <section aria-label="Stopped sharing">
          <h3>Stopped sharing</h3>
          <ul className="weigh-list">
            {ends.map((e) => (
              <li key={e.linkId}>
                {e.by === 'them'
                  ? `${e.name} stopped sharing on ${day(e.endedAt)}.`
                  : `Your link with ${e.name} ended on ${day(e.endedAt)}.`}
              </li>
            ))}
          </ul>
          <p className="muted">You can't see their data now. Send a new code to work together again.</p>
        </section>
      )}
      {templates && (
        <section aria-label="Program templates">
          <h3>Program templates</h3>
          <p className="muted">Make a plan once. Then add it to any client from their page.</p>
          {programs === null ? (
            <Skeleton cards={1} lines={1} />
          ) : programs.length ? (
            <ul className="session-list">
              {programs.map((p) => (
                <li key={p.id} className="plan-card">
                  <div>
                    <strong>{p.name}</strong>
                    <br />
                    <span className="muted">{p.days.map((d) => d.name).join(' · ')}</span>
                  </div>
                  <button className="link" aria-label={`Edit ${p.name}`} onClick={() => setEditingProgram(p)}>Edit</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No templates yet.</p>
          )}
          <button className="add" onClick={() => setEditingProgram({ name: '', days: [{ dayIndex: 0, name: '', exercises: [] }] })}>+ New template</button>
        </section>
      )}
    </main>
  )
}
