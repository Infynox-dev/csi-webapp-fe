import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import {
  getKalamelaSeasonId,
  rememberActiveSeason,
  setKalamelaSeasonId,
  subscribeKalamelaSeason,
} from '../services/kalamelaSeason';
import { Button } from './ui';
import { formatRegistrationSeason } from '../services/authRouting';

type Season = { id: number; year: number; status: string; is_active: boolean };
type Catalog = {
  rules: Array<{ id: number; rule_key: string; display_name: string }>;
  fees: Array<{ id: number; name: string; amount: number }>;
  individual_events: Array<{ id: number; name: string }>;
  group_events: Array<{ id: number; name: string }>;
};

export const KalamelaSeasonBar: React.FC = () => {
  const queryClient = useQueryClient();
  const isAdmin = localStorage.getItem('user_type') === '1';
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(getKalamelaSeasonId());
  const [showOpen, setShowOpen] = useState(false);
  const [showCopy, setShowCopy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copyResult, setCopyResult] = useState('');
  const [sourceId, setSourceId] = useState<number | ''>('');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [ruleIds, setRuleIds] = useState<number[]>([]);
  const [feeIds, setFeeIds] = useState<number[]>([]);
  const [eventKeys, setEventKeys] = useState<string[]>([]);
  const [includeSchedules, setIncludeSchedules] = useState(true);

  const load = async () => {
    const list = await api.listKalamelaSeasons(isAdmin ? 'admin' : 'official');
    setSeasons(list);
    const active = list.find((season) => season.status === 'active');
    if (active) rememberActiveSeason(active.id);
    const stored = getKalamelaSeasonId();
    const known = list.some((season) => season.id === stored);
    const next = known && stored != null ? stored : active?.id ?? null;
    if (next != null) setKalamelaSeasonId(next);
    setSelectedId(next);
  };

  useEffect(() => {
    load().catch((err) => setError(err?.message || 'Could not load seasons'));
    return subscribeKalamelaSeason(() => setSelectedId(getKalamelaSeasonId()));
  }, [isAdmin]);

  const selected = seasons.find((season) => season.id === selectedId) || null;
  const active = seasons.find((season) => season.status === 'active') || null;
  const viewingActive = selected != null && selected.status === 'active';

  const refreshPages = async () => {
    await queryClient.invalidateQueries({ queryKey: ['kalamela'] });
  };

  const onSelect = async (value: string) => {
    const id = Number(value);
    setKalamelaSeasonId(id);
    setSelectedId(id);
    await refreshPages();
  };

  const openSeason = async () => {
    setBusy(true);
    setError('');
    try {
      const opened = await api.openKalamelaSeason((active?.year ?? 0) + 1);
      setShowOpen(false);
      setKalamelaSeasonId(opened.id);
      await load();
      await refreshPages();
    } catch (err: any) {
      setError(err?.message || 'Could not open the season');
    } finally {
      setBusy(false);
    }
  };

  const loadCatalog = async (id: number) => {
    const data = await api.getKalamelaSeasonCatalog(id);
    setCatalog(data);
    setRuleIds(data.rules.map((rule) => rule.id));
    setFeeIds(data.fees.map((fee) => fee.id));
    setEventKeys([
      ...data.individual_events.map((event) => `individual:${event.id}`),
      ...data.group_events.map((event) => `group:${event.id}`),
    ]);
  };

  const startCopy = async () => {
    const older = seasons.filter((season) => season.status !== 'active');
    if (!older.length) {
      setError('There is no older season to copy from.');
      return;
    }
    setError('');
    setCopyResult('');
    setSourceId(older[0].id);
    setShowCopy(true);
    try {
      await loadCatalog(older[0].id);
    } catch (err: any) {
      setError(err?.message || 'Could not load the older season');
    }
  };

  const toggle = (list: number[], id: number, setList: (ids: number[]) => void) => {
    setList(list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
  };

  const copySeason = async () => {
    if (!catalog || sourceId === '') return;
    setBusy(true);
    setError('');
    try {
      const allRules = ruleIds.length === catalog.rules.length;
      const allFees = feeIds.length === catalog.fees.length;
      const allEvents = eventKeys.length === catalog.individual_events.length + catalog.group_events.length;
      const result = await api.copyKalamelaSeason({
        source_season_id: sourceId,
        rules: allRules ? 'all' : ruleIds,
        fees: allFees ? 'all' : feeIds,
        events: allEvents
          ? 'all'
          : eventKeys.map((key) => {
              const [event_type, id] = key.split(':');
              return { id: Number(id), event_type: event_type as 'individual' | 'group' };
            }),
        include_schedules: includeSchedules,
      });
      const skipped = [
        ...result.skipped.rules,
        ...result.skipped.fees,
        ...result.skipped.individual_events,
        ...result.skipped.group_events,
      ];
      setCopyResult(
        `Copied ${result.copied.rules} rules, ${result.copied.fees} fees, ${result.copied.individual_events} individual events, ${result.copied.group_events} group events, ${result.copied.schedules} schedules.` +
          (skipped.length ? ` Skipped existing names: ${skipped.join(', ')}.` : '')
      );
      await refreshPages();
    } catch (err: any) {
      setError(err?.message || 'Could not copy');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-sm font-medium text-textDark" htmlFor="kalamela-season">
          Season
        </label>
        <select
          id="kalamela-season"
          className="h-10 rounded-md border border-borderColor bg-white px-3 text-sm"
          value={selectedId ?? ''}
          onChange={(event) => onSelect(event.target.value)}
        >
          {seasons.map((season) => (
            <option key={season.id} value={season.id}>
              {formatRegistrationSeason(season.year)} {season.status === 'active' ? '(active)' : '(closed)'}
            </option>
          ))}
        </select>
        {isAdmin && viewingActive && (
          <>
            <Button type="button" variant="outline" size="sm" onClick={() => { setError(''); setShowOpen(true); }}>
              Open new season
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={startCopy}>
              Copy from previous
            </Button>
          </>
        )}
      </div>

      {selected && selected.status !== 'active' && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {formatRegistrationSeason(selected.year)} is closed. You can look through it, and changes are turned off. The current season is {active ? formatRegistrationSeason(active.year) : 'the active season'}.
        </div>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}

      {showOpen && (
        <div className="rounded-md border border-borderColor bg-white p-4 shadow-sm">
          <h2 className="font-semibold text-textDark">Open a new season</h2>
          <p className="mt-1 text-sm text-textMuted">
            This opens {active ? formatRegistrationSeason(active.year + 1) : 'the next season'}. It starts empty. Rules, fees, events, entries, and scores are not copied. {active ? formatRegistrationSeason(active.year) : 'The current season'} becomes read-only.
          </p>
          <div className="mt-3 flex gap-2">
            <Button type="button" size="sm" onClick={openSeason} disabled={busy || !active} isLoading={busy}>
              Open {active ? formatRegistrationSeason(active.year + 1) : 'season'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowOpen(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {showCopy && catalog && (
        <div className="rounded-md border border-borderColor bg-white p-4 shadow-sm space-y-3">
          <h2 className="font-semibold text-textDark">Copy into the active season</h2>
          <p className="text-sm text-textMuted">
            Copies are new rows. Names already on the active season are skipped. Entries, payments, scores, appeals, and exclusions stay on the old season.
          </p>
          <select
            className="h-10 rounded-md border border-borderColor px-3 text-sm"
            value={sourceId}
            onChange={(event) => {
              const id = Number(event.target.value);
              setSourceId(id);
              loadCatalog(id).catch((err) => setError(err?.message || 'Could not load that season'));
            }}
          >
            {seasons.filter((season) => season.status !== 'active').map((season) => (
              <option key={season.id} value={season.id}>{formatRegistrationSeason(season.year)}</option>
            ))}
          </select>
          <CopyList title="Rules" items={catalog.rules.map((rule) => ({ id: rule.id, label: rule.display_name || rule.rule_key }))} selected={ruleIds} onToggle={(id) => toggle(ruleIds, id, setRuleIds)} onAll={() => setRuleIds(catalog.rules.map((rule) => rule.id))} />
          <CopyList title="Fees" items={catalog.fees.map((fee) => ({ id: fee.id, label: `${fee.name} (${fee.amount})` }))} selected={feeIds} onToggle={(id) => toggle(feeIds, id, setFeeIds)} onAll={() => setFeeIds(catalog.fees.map((fee) => fee.id))} />
          <CopyList
            title="Events"
            items={[
              ...catalog.individual_events.map((event) => ({ id: `individual:${event.id}`, label: `${event.name} (individual)` })),
              ...catalog.group_events.map((event) => ({ id: `group:${event.id}`, label: `${event.name} (group)` })),
            ]}
            selected={eventKeys}
            onToggle={(id) => setEventKeys(eventKeys.includes(String(id)) ? eventKeys.filter((key) => key !== id) : [...eventKeys, String(id)])}
            onAll={() => setEventKeys([
              ...catalog.individual_events.map((event) => `individual:${event.id}`),
              ...catalog.group_events.map((event) => `group:${event.id}`),
            ])}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={includeSchedules} onChange={(event) => setIncludeSchedules(event.target.checked)} />
            Also copy schedules for the selected events
          </label>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={copySeason} disabled={busy} isLoading={busy}>
              Copy selected
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowCopy(false)}>
              Close
            </Button>
          </div>
          {copyResult && <p className="text-sm text-textDark">{copyResult}</p>}
        </div>
      )}
    </div>
  );
};

function CopyList<T extends string | number>({
  title,
  items,
  selected,
  onToggle,
  onAll,
}: {
  title: string;
  items: Array<{ id: T; label: string }>;
  selected: T[];
  onToggle: (id: T) => void;
  onAll: () => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium">{title}</span>
        <button type="button" className="text-xs text-primary" onClick={onAll}>Select all</button>
      </div>
      <div className="max-h-32 overflow-auto rounded border border-borderColor p-2 text-sm">
        {items.length === 0 && <p className="text-textMuted">None</p>}
        {items.map((item) => (
          <label key={String(item.id)} className="flex items-center gap-2 py-0.5">
            <input type="checkbox" checked={selected.includes(item.id)} onChange={() => onToggle(item.id)} />
            {item.label}
          </label>
        ))}
      </div>
    </div>
  );
}
