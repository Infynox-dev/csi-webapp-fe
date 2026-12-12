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
type CatalogEvent = { id: number; name: string; entries?: number; scores?: number; schedules?: number };
type Catalog = {
  rules: Array<{ id: number; rule_key: string; display_name: string; rule_value?: string }>;
  fees: Array<{ id: number; name: string; amount: number }>;
  individual_events: CatalogEvent[];
  group_events: CatalogEvent[];
};

export const KalamelaSeasonBar: React.FC<{ placement?: 'bar' | 'master' }> = ({ placement = 'bar' }) => {
  const queryClient = useQueryClient();
  const isAdmin = localStorage.getItem('user_type') === '1';
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(getKalamelaSeasonId());
  const [showOpen, setShowOpen] = useState(false);
  const [openStep, setOpenStep] = useState<1 | 2 | 3 | 4>(1);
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
  const [includeEntries, setIncludeEntries] = useState(false);
  const [includeScores, setIncludeScores] = useState(false);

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
      const allRules = !!catalog && ruleIds.length === catalog.rules.length;
      const allFees = !!catalog && feeIds.length === catalog.fees.length;
      const allEvents = !!catalog && eventKeys.length === catalog.individual_events.length + catalog.group_events.length;
      const opened = await api.openKalamelaSeason({
        year: (active?.year ?? 0) + 1,
        rules: !catalog || ruleIds.length === 0 ? [] : allRules ? 'all' : ruleIds,
        fees: !catalog || feeIds.length === 0 ? [] : allFees ? 'all' : feeIds,
        events: !catalog || eventKeys.length === 0 ? [] : allEvents ? 'all' : eventKeys.map((key) => {
          const [event_type, id] = key.split(':');
          return { id: Number(id), event_type: event_type as 'individual' | 'group' };
        }),
        include_schedules: includeSchedules,
        include_entries: includeEntries,
        include_scores: includeScores,
      });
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
        include_entries: includeEntries,
        include_scores: includeScores,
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

  const openActions = isAdmin && viewingActive && (
    <>
      <Button type="button" variant="outline" size="sm" onClick={() => {
        setError('');
        setOpenStep(1);
        setShowCopy(false);
        setShowOpen(true);
        if (active) loadCatalog(active.id).catch((err) => setError(err?.message || 'Could not load this season'));
      }}>
        Open new season
      </Button>
      {seasons.some((season) => season.status !== 'active') && (
        <Button type="button" variant="outline" size="sm" onClick={() => { setShowOpen(false); startCopy(); }}>
          Copy from previous
        </Button>
      )}
    </>
  );

  return (
    <div className="mb-4 space-y-3">
      {placement === 'bar' && (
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
        </div>
      )}

      {placement === 'master' && !showOpen && (
        <div className="rounded-md border border-borderColor bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-textDark">Season</h2>
              <p className="text-sm text-textMuted">
                {active ? `${formatRegistrationSeason(active.year)} is the active season.` : 'No active season.'} Open the next season here, or copy rules, fees, events, entries, and scores into it.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">{openActions}</div>
          </div>
        </div>
      )}

      {placement === 'bar' && selected && selected.status !== 'active' && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {formatRegistrationSeason(selected.year)} is closed. You can look through it, and changes are turned off. The current season is {active ? formatRegistrationSeason(active.year) : 'the active season'}.
        </div>
      )}
      {placement === 'master' && error && <p className="text-sm text-danger">{error}</p>}

      {placement === 'master' && showOpen && active && (
        <SeasonOpenWizard
          fromLabel={formatRegistrationSeason(active.year)}
          toLabel={formatRegistrationSeason(active.year + 1)}
          step={openStep}
          onStep={setOpenStep}
          catalog={catalog}
          ruleIds={ruleIds}
          feeIds={feeIds}
          eventKeys={eventKeys}
          setRuleIds={setRuleIds}
          setFeeIds={setFeeIds}
          setEventKeys={setEventKeys}
          includeSchedules={includeSchedules}
          includeEntries={includeEntries}
          includeScores={includeScores}
          setIncludeSchedules={setIncludeSchedules}
          setIncludeEntries={setIncludeEntries}
          setIncludeScores={setIncludeScores}
          busy={busy}
          onCancel={() => setShowOpen(false)}
          onOpen={openSeason}
        />
      )}

      {placement === 'master' && showCopy && catalog && (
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
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={includeEntries} onChange={(event) => setIncludeEntries(event.target.checked)} />
            Also copy entries for the selected events
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={includeScores}
              onChange={(event) => {
                setIncludeScores(event.target.checked);
                if (event.target.checked) setIncludeEntries(true);
              }}
            />
            Also copy scores for those entries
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

const OPEN_STEPS = ['Rules', 'Fees', 'Events', 'Review'] as const;

function SeasonOpenWizard({
  fromLabel,
  toLabel,
  step,
  onStep,
  catalog,
  ruleIds,
  feeIds,
  eventKeys,
  setRuleIds,
  setFeeIds,
  setEventKeys,
  includeSchedules,
  includeEntries,
  includeScores,
  setIncludeSchedules,
  setIncludeEntries,
  setIncludeScores,
  busy,
  onCancel,
  onOpen,
}: {
  fromLabel: string;
  toLabel: string;
  step: 1 | 2 | 3 | 4;
  onStep: (step: 1 | 2 | 3 | 4) => void;
  catalog: Catalog | null;
  ruleIds: number[];
  feeIds: number[];
  eventKeys: string[];
  setRuleIds: (ids: number[]) => void;
  setFeeIds: (ids: number[]) => void;
  setEventKeys: (keys: string[]) => void;
  includeSchedules: boolean;
  includeEntries: boolean;
  includeScores: boolean;
  setIncludeSchedules: (value: boolean) => void;
  setIncludeEntries: (value: boolean) => void;
  setIncludeScores: (value: boolean) => void;
  busy: boolean;
  onCancel: () => void;
  onOpen: () => void;
}) {
  const [query, setQuery] = useState('');
  const [eventView, setEventView] = useState<'grouped' | 'individual' | 'group'>('grouped');

  const events = catalog
    ? [
        ...catalog.individual_events.map((event) => ({ ...event, key: `individual:${event.id}`, kind: 'Individual' as const })),
        ...catalog.group_events.map((event) => ({ ...event, key: `group:${event.id}`, kind: 'Group' as const })),
      ]
    : [];
  const selectedEvents = events.filter((event) => eventKeys.includes(event.key));
  const sum = (pick: (event: CatalogEvent) => number) => selectedEvents.reduce((total, event) => total + pick(event), 0);
  const scheduleCount = sum((event) => event.schedules || 0);
  const entryCount = sum((event) => event.entries || 0);
  const scoreCount = sum((event) => event.scores || 0);
  const selectedRules = catalog?.rules.filter((rule) => ruleIds.includes(rule.id)) ?? [];
  const selectedFees = catalog?.fees.filter((fee) => feeIds.includes(fee.id)) ?? [];

  const go = (next: 1 | 2 | 3 | 4) => {
    setQuery('');
    onStep(next);
  };

  return (
    <div className="rounded-md border border-borderColor bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold text-textDark">Open {toLabel}</h2>
        <p className="text-xs text-textMuted">Step {step} of 4</p>
      </div>
      <p className="mt-1 text-sm text-textMuted">
        {fromLabel} closes and becomes read-only. {toLabel} starts with the items you keep.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {OPEN_STEPS.map((name, index) => {
          const number = (index + 1) as 1 | 2 | 3 | 4;
          const current = number === step;
          return (
            <button
              key={name}
              type="button"
              onClick={() => go(number)}
              className={`rounded-full px-3 py-1 text-xs ${current ? 'bg-primary text-white' : 'bg-bgLight text-textDark'}`}
            >
              {number}. {name}
            </button>
          );
        })}
      </div>

      {!catalog && <p className="mt-4 text-sm text-textMuted">Loading {fromLabel}…</p>}

      {catalog && step === 1 && (
        <PickPage
          title="Rules"
          query={query}
          onQuery={setQuery}
          selectedCount={ruleIds.length}
          total={catalog.rules.length}
          items={catalog.rules.map((rule) => ({
            id: rule.id,
            label: rule.display_name || rule.rule_key,
            detail: rule.rule_value || undefined,
          }))}
          selected={ruleIds}
          onChange={setRuleIds}
        />
      )}

      {catalog && step === 2 && (
        <PickPage
          title="Fees"
          query={query}
          onQuery={setQuery}
          selectedCount={feeIds.length}
          total={catalog.fees.length}
          items={catalog.fees.map((fee) => ({
            id: fee.id,
            label: fee.name,
            detail: `₹${fee.amount}`,
          }))}
          selected={feeIds}
          onChange={setFeeIds}
        />
      )}

      {catalog && step === 3 && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-textDark">Events</h3>
              <p className="text-sm text-textMuted">{eventKeys.length} of {events.length} selected</p>
            </div>
            <div className="flex rounded-md border border-borderColor p-0.5 text-sm">
              {(['grouped', 'individual', 'group'] as const).map((view) => (
                <button
                  key={view}
                  type="button"
                  onClick={() => setEventView(view)}
                  className={`rounded px-3 py-1 ${eventView === view ? 'bg-primary text-white' : 'text-textDark'}`}
                >
                  {view === 'grouped' ? 'Grouped' : view === 'individual' ? 'Individual' : 'Group'}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <CarryToggle checked={includeSchedules} onChange={setIncludeSchedules} label="Schedules" count={scheduleCount} hint="Stage times for the selected events" />
            <CarryToggle checked={includeEntries} onChange={setIncludeEntries} label="Entries" count={entryCount} hint="Participants and chest numbers" />
            <CarryToggle
              checked={includeScores}
              onChange={(checked) => {
                setIncludeScores(checked);
                if (checked) setIncludeEntries(true);
              }}
              label="Scores"
              count={scoreCount}
              hint="Marks and ranks. Entries come with them."
            />
          </div>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search events"
            className="h-10 w-full rounded-md border border-borderColor px-3 text-sm"
          />
          {(eventView === 'grouped' || eventView === 'individual') && (
            <PickPage
              title="Individual"
              query={query}
              selectedCount={selectedEvents.filter((event) => event.kind === 'Individual').length}
              total={catalog.individual_events.length}
              items={events.filter((event) => event.kind === 'Individual').map((event) => ({
                id: event.key,
                label: event.name,
                detail: `${event.entries || 0} entries · ${event.scores || 0} scores`,
              }))}
              selected={eventKeys}
              onChange={setEventKeys}
            />
          )}
          {(eventView === 'grouped' || eventView === 'group') && (
            <PickPage
              title="Group"
              query={query}
              selectedCount={selectedEvents.filter((event) => event.kind === 'Group').length}
              total={catalog.group_events.length}
              items={events.filter((event) => event.kind === 'Group').map((event) => ({
                id: event.key,
                label: event.name,
                detail: `${event.entries || 0} entries · ${event.scores || 0} scores`,
              }))}
              selected={eventKeys}
              onChange={setEventKeys}
            />
          )}
        </div>
      )}

      {catalog && step === 4 && (
        <div className="mt-4 space-y-4 text-sm">
          <ReviewBlock
            title={`Rules · ${selectedRules.length} of ${catalog.rules.length}`}
            lines={selectedRules.map((rule) => rule.rule_value ? `${rule.display_name || rule.rule_key} · ${rule.rule_value}` : (rule.display_name || rule.rule_key))}
          />
          <ReviewBlock
            title={`Fees · ${selectedFees.length} of ${catalog.fees.length}`}
            lines={selectedFees.map((fee) => `${fee.name} · ₹${fee.amount}`)}
          />
          <ReviewBlock
            title={`Individual events · ${selectedEvents.filter((event) => event.kind === 'Individual').length} of ${catalog.individual_events.length}`}
            lines={selectedEvents.filter((event) => event.kind === 'Individual').map((event) => `${event.name} · ${event.entries || 0} entries · ${event.scores || 0} scores`)}
          />
          <ReviewBlock
            title={`Group events · ${selectedEvents.filter((event) => event.kind === 'Group').length} of ${catalog.group_events.length}`}
            lines={selectedEvents.filter((event) => event.kind === 'Group').map((event) => `${event.name} · ${event.entries || 0} entries · ${event.scores || 0} scores`)}
          />
          <ReviewBlock
            title="Also carried with the selected events"
            lines={[
              includeSchedules ? `Schedules · ${scheduleCount}` : 'Schedules stay behind',
              includeEntries ? `Entries · ${entryCount}` : 'Entries stay behind',
              includeScores ? `Scores · ${scoreCount}` : 'Scores stay behind',
            ]}
          />
          <p className="text-textMuted">Payments, appeals, and exclusions stay in {fromLabel}. Districts pay again in {toLabel}.</p>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        {step > 1 && (
          <Button type="button" variant="outline" size="sm" onClick={() => go((step - 1) as 1 | 2 | 3 | 4)}>Back</Button>
        )}
        {step < 4 ? (
          <Button type="button" size="sm" onClick={() => go((step + 1) as 1 | 2 | 3 | 4)} disabled={!catalog}>Next</Button>
        ) : (
          <Button type="button" size="sm" onClick={onOpen} disabled={busy || !catalog} isLoading={busy}>Open {toLabel}</Button>
        )}
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

function PickPage<T extends string | number>({
  title,
  query,
  onQuery,
  selectedCount,
  total,
  items,
  selected,
  onChange,
}: {
  title: string;
  query: string;
  onQuery?: (value: string) => void;
  selectedCount: number;
  total: number;
  items: Array<{ id: T; label: string; detail?: string }>;
  selected: T[];
  onChange: (ids: T[]) => void;
}) {
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? items.filter((item) => `${item.label} ${item.detail || ''}`.toLowerCase().includes(needle))
    : items;
  const visibleIds = visible.map((item) => item.id);
  const allVisible = visibleIds.length > 0 && visibleIds.every((id) => selected.includes(id));

  const applyVisible = (keep: boolean) => {
    const shown = new Set(visibleIds);
    if (keep) {
      onChange([...selected, ...visibleIds.filter((id) => !selected.includes(id))]);
    } else {
      onChange(selected.filter((id) => !shown.has(id)));
    }
  };

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-textDark">{title}</h3>
          <p className="text-sm text-textMuted">{selectedCount} of {total} selected{needle ? ` · ${visible.length} match` : ''}</p>
        </div>
        <button type="button" className="text-sm text-primary" onClick={() => applyVisible(!allVisible)}>
          {allVisible ? 'Clear' : 'Select all'}
        </button>
      </div>
      {onQuery && (
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={`Search ${title.toLowerCase()}`}
          className="mt-3 h-10 w-full rounded-md border border-borderColor px-3 text-sm"
        />
      )}
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
        {visible.length === 0 && <p className="text-sm text-textMuted">None</p>}
        {visible.map((item) => (
          <label key={String(item.id)} className="flex items-start gap-2 rounded-md border border-borderColor px-3 py-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={selected.includes(item.id)}
              onChange={() => onChange(selected.includes(item.id) ? selected.filter((id) => id !== item.id) : [...selected, item.id])}
            />
            <span>
              <span className="text-textDark">{item.label}</span>
              {item.detail && <span className="block text-xs text-textMuted">{item.detail}</span>}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

function ReviewBlock({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div>
      <h3 className="font-semibold text-textDark">{title}</h3>
      {lines.length === 0 ? (
        <p className="mt-1 text-textMuted">None selected</p>
      ) : (
        <ul className="mt-1 space-y-1 text-textDark">
          {lines.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}
        </ul>
      )}
    </div>
  );
}

function CarryToggle({
  checked,
  onChange,
  label,
  count,
  hint,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  count: number;
  hint: string;
}) {
  return (
    <label className="flex items-start gap-2">
      <input type="checkbox" className="mt-0.5" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <span className="text-textDark">{label}</span>
        <span className="text-textMuted"> · {count}</span>
        <span className="block text-xs text-textMuted">{hint}</span>
      </span>
    </label>
  );
}

function CopyList<T extends string | number>({
  title,
  items,
  selected,
  onToggle,
  onAll,
  allLabel = 'Select all',
}: {
  title: string;
  items: Array<{ id: T; label: string }>;
  selected: T[];
  onToggle: (id: T) => void;
  onAll: () => void;
  allLabel?: string;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className="text-sm font-medium">{title}</span>
        <button type="button" className="text-xs text-primary" onClick={onAll}>{allLabel}</button>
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
