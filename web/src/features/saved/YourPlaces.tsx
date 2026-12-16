import { useCallback, useEffect, useState } from 'react'
import { ApiError, listFacilities, listReportCounts, type ReportCount } from '../../api/facilities'
import type { CampusBuilding } from '../../map/adapter'
import { BUILDINGS_IN_3D } from '../../map/floor3d/diorama/styles'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { reportSummary, updatedLabel } from '../places/updateChoices'
import { useNow } from '../places/useNow'
import { confirmationProgress, plural } from '../places/reportStanding'
import { changeDetail, changeTitle, markChanges, toggleFollow, useChanges, useFollows } from './follows'
import { SavedPlacesList } from './SavedPlacesList'
import type { SavedPlace } from './savedPlaces'
import { useYourUpdates, type YourUpdate } from './yourUpdates'
import './saved.css'

type Tab = 'saved' | 'following' | 'changes' | 'updates'

/**
 * Me → your places: saved places (#341), followed facilities and their
 * changes (#299), and the updates this browser sent with how they helped
 * (#298). All of it is kept on this browser only.
 */
export function YourPlaces({ buildings, onOpen }: { buildings: CampusBuilding[] | null; onOpen: (place: SavedPlace) => void }) {
  const unread = useChanges().filter((change) => !change.read).length
  const [tab, setTab] = useState<Tab>(unread > 0 ? 'changes' : 'saved')
  const tabs: [Tab, string][] = [['saved', 'Saved'], ['following', 'Following'], ['changes', unread ? `Changes (${unread} new)` : 'Changes'], ['updates', 'My updates']]
  const nameOf = (code: string) => buildings?.find((building) => building.code === code)?.name ?? `Building ${code}`

  return (
    <section className="your-places" aria-label="Your places">
      <div className="your-places-tabs" role="tablist" aria-label="Your places">
        {tabs.map(([key, label]) => (
          <button key={key} type="button" role="tab" id={`your-places-${key}`} aria-selected={tab === key} aria-controls="your-places-panel"
            onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      <div id="your-places-panel" role="tabpanel" aria-labelledby={`your-places-${tab}`}>
        {tab === 'saved' && <SavedPlacesList buildings={buildings} onOpen={onOpen} />}
        {tab === 'following' && <FollowingList nameOf={nameOf} onOpen={onOpen} />}
        {tab === 'changes' && <ChangesList nameOf={nameOf} onOpen={onOpen} />}
        {tab === 'updates' && <UpdatesList nameOf={nameOf} />}
      </div>
    </section>
  )
}

const opened = (facilityId: string, buildingCode: string, name: string): SavedPlace => ({ kind: 'facility', id: facilityId, buildingCode, name })

/** Loads every building that opens in 3D, so the requests never say which places are followed or whose updates are whose. */
function useEveryBuilding<T>(load: (code: string, signal: AbortSignal) => Promise<T[]>) {
  const [loaded, setLoaded] = useState<{ items: T[]; failed: boolean } | null>(null)
  const [round, setRound] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([...BUILDINGS_IN_3D].map((code) => load(code, controller.signal))).then((results) => {
      if (controller.signal.aborted) return
      const failed = results.some((result) => result.status === 'rejected' && result.reason instanceof ApiError)
      const unexpected = results.find((result) => result.status === 'rejected' && !(result.reason instanceof ApiError))
      if (unexpected?.status === 'rejected') throw unexpected.reason
      setLoaded({ items: results.flatMap((result) => result.status === 'fulfilled' ? result.value : []), failed })
    })
    return () => controller.abort()
  }, [load, round])
  return { loaded, refresh: useCallback(() => setRound((n) => n + 1), []) }
}

const loadFacilities = (code: string, signal: AbortSignal) => listFacilities(code, signal)
const loadCounts = (code: string, signal: AbortSignal) => listReportCounts(code, signal)

/** Followed facilities with their latest report; each can be unfollowed here. */
export function FollowingList({ nameOf, onOpen }: { nameOf: (code: string) => string; onOpen: (place: SavedPlace) => void }) {
  const followed = useFollows()
  const { loaded } = useEveryBuilding(loadFacilities)
  const now = useNow()
  if (followed.length === 0) return <p className="your-places-empty">Not following anything yet. Tap <strong>Follow</strong> on a facility to hear when someone reports a change.</p>
  return <>
    <p className="your-places-note">Saved on this browser · no account needed</p>
    <ul className="your-places-list">
      {followed.map((follow) => {
        const facility = loaded?.items.find((item) => item.id === follow.facilityId)
        return <li key={follow.facilityId}>
          <button type="button" className="saved-place-open" onClick={() => onOpen(opened(follow.facilityId, follow.buildingCode, follow.name))}>
            <Icon name="bell" size={22} />
            <span><strong>{facility?.name ?? follow.name}</strong><small>{nameOf(follow.buildingCode)}</small>
              {facility && <FollowedState facility={facility} now={now} />}</span>
          </button>
          {facility
            ? <button type="button" className="follow-toggle is-following" aria-pressed="true" title={`Stop following ${facility.name}`}
              onClick={() => toggleFollow(facility, follow.buildingCode)}><Icon name="bell" size={18} /><span className="visually-hidden">Following</span></button>
            : null}
        </li>
      })}
    </ul>
    <p className="your-places-note">Changes appear inside Orion, including when you come back after closing it.</p>
  </>
}

function FollowedState({ facility, now }: { facility: Facility; now: number }) {
  const { state } = facility
  if (state.updatedAt === null) return <small>No report yet</small>
  const progress = state.uncertain ? confirmationProgress(state) : null
  return <small className={state.uncertain ? 'is-uncertain' : ''}>
    {state.uncertain ? `Uncertain · ${progress}` : reportSummary(facility).headline} · {updatedLabel(state.updatedAt, now)}
  </small>
}

/** Changes to followed facilities, newest first. Opening the tab marks them read. */
function ChangesList({ nameOf, onOpen }: { nameOf: (code: string) => string; onOpen: (place: SavedPlace) => void }) {
  const list = useChanges()
  const unread = list.filter((change) => !change.read).length
  useEffect(() => { if (unread > 0) markChanges('read') }, [unread])
  if (list.length === 0) return <p className="your-places-empty">No changes yet. When someone reports on a facility you follow, it shows here.</p>
  return <>
    <ul className="your-places-list">
      {list.map((change) => <li key={`${change.facilityId}:${change.reportVersion}`} className="your-change">
        <span><strong>{changeTitle(change)}</strong><small>{nameOf(change.buildingCode)} · {changeDetail(change)}</small></span>
        <button type="button" className="your-change-open" onClick={() => onOpen(opened(change.facilityId, change.buildingCode, change.name))}>
          View latest report<Icon name="back" className="room-facility-chevron" size={16} />
        </button>
      </li>)}
    </ul>
    <p className="your-places-note">A first report can alert you before others confirm it. Each change appears once.</p>
  </>
}

/** The updates this browser sent, with how often each was seen, confirmed and thanked (#298). No points or rankings. */
export function UpdatesList({ nameOf }: { nameOf: (code: string) => string }) {
  const updates = useYourUpdates()
  const { loaded, refresh } = useEveryBuilding(loadCounts)
  const countsOf = (update: YourUpdate): ReportCount | undefined =>
    loaded?.items.find((count) => count.facilityId === update.facilityId && count.reportVersion === update.reportVersion)
  const now = useNow()
  return <>
    <div className="your-updates-heading">
      <h2>Your updates</h2>
      {updates.length > 0 && <button type="button" onClick={refresh}><Icon name="rotate" size={18} />Refresh</button>}
    </div>
    {updates.length === 0
      ? <p className="your-places-empty">A small update helps the next person. When you tell others whether a facility works, it shows here with how it helped.</p>
      : <ul className="your-places-list">
        {updates.map((update) => {
          const counts = countsOf(update)
          return <li key={`${update.facilityId}:${update.reportVersion}`} className="your-update">
            <strong>{update.name} · {update.headline}</strong>
            <small>{nameOf(update.buildingCode)} · Your update · {updatedLabel(update.at, now)}</small>
            <dl>
              <div><dt>Times seen</dt><dd>{counts?.seen ?? 0}</dd></div>
              <div><dt>{plural(counts?.confirmations ?? 0, 'Confirmation').replace(/^\d+ /, '')}</dt><dd>{counts?.confirmations ?? 0}</dd></div>
              <div><dt>Thanks</dt><dd>{counts?.thanks ?? 0}</dd></div>
            </dl>
          </li>
        })}
      </ul>}
    {loaded?.failed && <p className="your-places-note" role="status">Some counts couldn't be loaded. Try Refresh.</p>}
    {updates.length > 0 && <p className="your-places-note">Refresh to see counts from other phones.</p>}
    <p className="your-places-note your-places-callout">This browser remembers your updates. Clearing browser data or changing phone loses this list.</p>
  </>
}
