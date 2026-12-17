import { useCallback, useEffect, useState } from 'react'
import { listFacilities, listReportCounts, type ReportCount } from '../../api/facilities'
import type { CampusBuilding } from '../../map/adapter'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { reportSummary, updatedLabel } from '../places/updateChoices'
import { useNow } from '../places/useNow'
import { confirmationProgress } from '../places/reportStanding'
import { changeDetail, changeKey, changeTitle, followStatus, markRead, unfollow, useChanges, useFollows } from './follows'
import { loadEveryBuilding, type PerBuilding } from './everyBuilding'
import { sameReport } from './reports'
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

/** One list from every 3D building, shared with the follow checks; `refresh` asks again. */
function useEveryBuilding<T>(kind: string, load: (code: string) => Promise<T[]>) {
  const [loaded, setLoaded] = useState<PerBuilding<T> | null>(null)
  const [fresh, setFresh] = useState(0)
  useEffect(() => {
    let current = true
    void loadEveryBuilding(kind, load, fresh > 0).then((answer) => { if (current) setLoaded(answer) })
    return () => { current = false }
  }, [kind, load, fresh])
  return { loaded, refresh: useCallback(() => setFresh((n) => n + 1), []) }
}

const loadFacilities = (code: string) => listFacilities(code)
const loadCounts = (code: string) => listReportCounts(code)

/** Followed facilities with their latest report. Each can be unfollowed here, also once it is gone from the map. */
export function FollowingList({ nameOf, onOpen }: { nameOf: (code: string) => string; onOpen: (place: SavedPlace) => void }) {
  const followed = useFollows()
  const { loaded } = useEveryBuilding('facilities', loadFacilities)
  const now = useNow()
  if (followed.length === 0) return <p className="your-places-empty">Not following anything yet. Tap <strong>Follow</strong> on a facility to hear when someone reports a change.</p>
  return <>
    <p className="your-places-note">Saved on this browser · no account needed</p>
    <ul className="your-places-list">
      {followed.map((follow) => {
        const status = followStatus(follow, loaded)
        const name = status.kind === 'listed' ? status.facility.name : follow.name
        const details = <span><strong>{name}</strong><small>{nameOf(follow.buildingCode)}</small>
          {status.kind === 'listed' && <FollowedState facility={status.facility} now={now} />}
          {status.kind === 'gone' && <small>No longer on the map</small>}</span>
        return <li key={follow.facilityId}>
          {status.kind === 'gone'
            ? <span className="saved-place-open"><Icon name="bell" size={22} />{details}</span>
            : <button type="button" className="saved-place-open" onClick={() => onOpen(opened(follow.facilityId, follow.buildingCode, name))}>
              <Icon name="bell" size={22} />{details}
            </button>}
          <button type="button" className="follow-toggle is-following" aria-pressed="true" title={`Stop following ${name}`} onClick={() => unfollow(follow.facilityId)}>
            <Icon name="bell" size={18} /><span className="visually-hidden">Following {name}</span>
          </button>
        </li>
      })}
    </ul>
    <p className="your-places-note">Changes appear inside Orion, including when you come back after closing it.</p>
  </>
}

function FollowedState({ facility, now }: { facility: Facility; now: number }) {
  const { state } = facility
  if (state.updatedAt === null) return <small>No report yet</small>
  return <small className={state.uncertain ? 'is-uncertain' : ''}>
    {state.uncertain ? `Uncertain · ${confirmationProgress(state)}` : reportSummary(facility).headline} · {updatedLabel(state.updatedAt, now)}
  </small>
}

/** Changes to followed facilities, newest first. Opening the tab marks them read. */
function ChangesList({ nameOf, onOpen }: { nameOf: (code: string) => string; onOpen: (place: SavedPlace) => void }) {
  const list = useChanges()
  const unread = list.filter((change) => !change.read).length
  useEffect(() => { if (unread > 0) markRead() }, [unread])
  if (list.length === 0) return <p className="your-places-empty">No changes yet. When someone reports on a facility you follow, it shows here.</p>
  return <>
    <ul className="your-places-list">
      {list.map((change) => <li key={changeKey(change)} className="your-change">
        <span><strong>{changeTitle(change)}</strong><small>{nameOf(change.buildingCode)} · {changeDetail(change)}</small></span>
        <button type="button" className="your-change-open" onClick={() => onOpen(opened(change.facilityId, change.buildingCode, change.name))}>
          View latest report<Icon name="back" className="room-facility-chevron" size={16} />
        </button>
      </li>)}
    </ul>
    <p className="your-places-note">A first report can alert you before others confirm it. Each change appears once.</p>
  </>
}

/** One update with how often it was seen, confirmed and thanked; a report nobody counted shows zeros. No points or rankings. */
export function UpdateCard({ update, counts, buildingName, now }: { update: YourUpdate; counts: ReportCount | undefined; buildingName: string; now: number }) {
  const confirmations = counts?.confirmations ?? 0
  return <li className="your-update">
    <strong>{update.name} · {update.headline}</strong>
    <small>{buildingName} · Your update · {updatedLabel(update.at, now)}</small>
    <dl>
      <div><dt>Times seen</dt><dd>{counts?.seen ?? 0}</dd></div>
      <div><dt>{confirmations === 1 ? 'Confirmation' : 'Confirmations'}</dt><dd>{confirmations}</dd></div>
      <div><dt>Thanks</dt><dd>{counts?.thanks ?? 0}</dd></div>
    </dl>
  </li>
}

/** The updates this browser sent, with how they helped (#298). Refresh asks the server again. */
export function UpdatesList({ nameOf }: { nameOf: (code: string) => string }) {
  const updates = useYourUpdates()
  const { loaded, refresh } = useEveryBuilding('report-counts', loadCounts)
  const now = useNow()
  const counts = loaded?.flatMap((entry) => entry.items ?? []) ?? []
  return <>
    <div className="your-updates-heading">
      <h2>Your updates</h2>
      {updates.length > 0 && <button type="button" onClick={refresh}><Icon name="rotate" size={18} />Refresh</button>}
    </div>
    {updates.length === 0
      ? <p className="your-places-empty">A small update helps the next person. When you tell others whether a facility works, it shows here with how it helped.</p>
      : <ul className="your-places-list">
        {updates.map((update) => <UpdateCard key={changeKey(update)} update={update} counts={counts.find(sameReport(update))}
          buildingName={nameOf(update.buildingCode)} now={now} />)}
      </ul>}
    {loaded?.some((entry) => entry.items === null) && <p className="your-places-note" role="status">Some counts couldn't be loaded. Try Refresh.</p>}
    {updates.length > 0 && <p className="your-places-note">Refresh to see counts from other phones.</p>}
    <p className="your-places-note your-places-callout">This browser remembers your updates. Clearing browser data or changing phone loses this list.</p>
  </>
}
