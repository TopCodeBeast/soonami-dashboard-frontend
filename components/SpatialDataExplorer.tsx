'use client'

import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react'
import api from '@/lib/api'
import {
  ChevronLeft,
  ChevronRight,
  Database,
  RefreshCw,
  Search,
  ShieldCheck,
  TableProperties,
} from 'lucide-react'

const TABLE_NAMES = [
  'transitions',
  'trajectories',
  'world_states',
  'plans',
  'events',
] as const

type SpatialTableName = (typeof TABLE_NAMES)[number]

interface TableSummary {
  name: SpatialTableName
  label: string
  description: string
  rowCount: number
}

interface SpatialSummary {
  milestone: string
  source: {
    type: 'sqlite' | 'postgresql'
    label: string
  }
  readOnly: boolean
  tables: TableSummary[]
  generatedAt: string
}

interface SpatialTableResponse {
  table: SpatialTableName
  label: string
  description: string
  columns: string[]
  rows: Record<string, unknown>[]
  total: number
  limit: number
  offset: number
  readOnly: boolean
}

const PAGE_SIZE = 25

function isSpatialTableName(value: string): value is SpatialTableName {
  return TABLE_NAMES.includes(value as SpatialTableName)
}

function columnLabel(column: string): string {
  return column
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function errorMessage(error: any): string {
  const message = error?.response?.data?.message
  if (Array.isArray(message)) return message.join(', ')
  return message || error?.message || 'Could not load the Phase 3.2 training data.'
}

function cellValue(column: string, value: unknown): ReactNode {
  if (value === null || value === undefined || value === '') {
    return <span className="text-gray-400 dark:text-gray-500">—</span>
  }

  if (typeof value === 'object') {
    const formatted = JSON.stringify(value, null, 2)
    return (
      <details className="min-w-[10rem] max-w-sm">
        <summary className="cursor-pointer text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300">
          View JSON
        </summary>
        <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-lg bg-gray-950 p-3 text-xs text-gray-100">
          {formatted}
        </pre>
      </details>
    )
  }

  const text = String(value)
  const badgeColumns = new Set(['status', 'action_result', 'action_type', 'event_type', 'outcome'])
  if (badgeColumns.has(column)) {
    const positive = text === 'success' || text === 'complete' || text === 'active'
    const negative = text.startsWith('failure')
    const classes = positive
      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
      : negative
        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
        : 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
    return (
      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${classes}`}>
        {text.replace(/_/g, ' ')}
      </span>
    )
  }

  if (column === 'reward' || column === 'total_reward') {
    const numeric = Number(value)
    const color = numeric > 0
      ? 'text-emerald-700 dark:text-emerald-400'
      : numeric < 0
        ? 'text-rose-700 dark:text-rose-400'
        : 'text-gray-700 dark:text-gray-300'
    return <span className={`font-semibold tabular-nums ${color}`}>{text}</span>
  }

  const identifier = column.endsWith('_id') || column === 'user_id_hash' || column === 'state_id'
  return (
    <span
      className={`block max-w-xs truncate ${identifier ? 'font-mono text-xs' : ''}`}
      title={text}
    >
      {text}
    </span>
  )
}

export default function SpatialDataExplorer() {
  const [summary, setSummary] = useState<SpatialSummary | null>(null)
  const [tableData, setTableData] = useState<SpatialTableResponse | null>(null)
  const [selectedTable, setSelectedTable] = useState<SpatialTableName>('transitions')
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [summaryLoading, setSummaryLoading] = useState(true)
  const [tableLoading, setTableLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setSummaryLoading(true)

    api.get<SpatialSummary>('/spatial-data/summary')
      .then((response) => {
        if (!cancelled) {
          setSummary(response.data)
          setError('')
        }
      })
      .catch((requestError) => {
        if (!cancelled) setError(errorMessage(requestError))
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [refreshKey])

  useEffect(() => {
    let cancelled = false
    setTableLoading(true)

    api.get<SpatialTableResponse>(`/spatial-data/tables/${selectedTable}`, {
      params: {
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
        ...(search ? { search } : {}),
      },
    })
      .then((response) => {
        if (!cancelled) {
          setTableData(response.data)
          setError('')
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setTableData(null)
          setError(errorMessage(requestError))
        }
      })
      .finally(() => {
        if (!cancelled) setTableLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [page, refreshKey, search, selectedTable])

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil((tableData?.total || 0) / PAGE_SIZE)),
    [tableData?.total],
  )
  const selectedSummary = summary?.tables.find((table) => table.name === selectedTable)

  const selectTable = (name: string) => {
    if (!isSpatialTableName(name)) return
    setSelectedTable(name)
    setPage(1)
    setSearch('')
    setSearchInput('')
  }

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-xl dark:border-slate-700 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-400/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-indigo-200 ring-1 ring-inset ring-indigo-300/25">
                QA workspace
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200 ring-1 ring-inset ring-emerald-300/25">
                <ShieldCheck className="h-3.5 w-3.5" /> Read only
              </span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">AI Spatial — Phase 3.2</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
              Inspect the five training-data tables used for Milestone 3.2 without sharing database credentials or allowing browser-side writes.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 rounded-xl bg-white/5 p-4 ring-1 ring-inset ring-white/10 sm:min-w-64">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-indigo-400/15 p-2.5 text-indigo-200">
                <Database className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">Data source</p>
                <p className="font-semibold text-white">
                  {summaryLoading ? 'Connecting…' : summary?.source.label || 'Unavailable'}
                </p>
              </div>
            </div>
            <p className="text-xs leading-5 text-slate-400">Only approved columns and SELECT queries are exposed.</p>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
          <p className="font-semibold">The training database could not be displayed.</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      <section aria-label="Phase 3.2 tables" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {(summary?.tables || TABLE_NAMES.map((name) => ({
          name,
          label: columnLabel(name),
          description: '',
          rowCount: 0,
        }))).map((table) => {
          const active = table.name === selectedTable
          return (
            <button
              key={table.name}
              type="button"
              onClick={() => selectTable(table.name)}
              className={`rounded-xl border p-4 text-left transition-all ${
                active
                  ? 'border-indigo-500 bg-indigo-50 shadow-md ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:bg-indigo-950/40'
                  : 'border-gray-200 bg-white hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-gray-700 dark:bg-gray-800 dark:hover:border-indigo-600'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <span className={`rounded-lg p-2 ${active ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                  <TableProperties className="h-4 w-4" />
                </span>
                <span className="text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
                  {summaryLoading ? '–' : table.rowCount.toLocaleString()}
                </span>
              </div>
              <p className="mt-3 font-semibold text-gray-900 dark:text-white">{table.label}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500 dark:text-gray-400">
                {table.description || 'Milestone 3.2 training data'}
              </p>
            </button>
          )
        })}
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <div className="flex flex-col gap-4 border-b border-gray-200 p-5 dark:border-gray-700 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {selectedSummary?.label || tableData?.label || columnLabel(selectedTable)}
              </h2>
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300">
                {(tableData?.total ?? selectedSummary?.rowCount ?? 0).toLocaleString()} rows
              </span>
            </div>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {selectedSummary?.description || tableData?.description}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <form onSubmit={submitSearch} className="flex min-w-0 sm:w-80">
              <label htmlFor="spatial-search" className="sr-only">Search table</label>
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  id="spatial-search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder={`Search ${selectedTable.replace(/_/g, ' ')}…`}
                  className="h-10 w-full rounded-l-lg border border-gray-300 bg-white pl-9 pr-3 text-sm text-gray-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                  maxLength={100}
                />
              </div>
              <button type="submit" className="h-10 rounded-r-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-700">
                Search
              </button>
            </form>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-gray-300 px-3 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
            >
              <RefreshCw className={`h-4 w-4 ${summaryLoading || tableLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="min-h-72 overflow-x-auto">
          {tableLoading ? (
            <div className="flex min-h-72 items-center justify-center">
              <div className="text-center">
                <RefreshCw className="mx-auto h-7 w-7 animate-spin text-indigo-600" />
                <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">Loading read-only data…</p>
              </div>
            </div>
          ) : tableData && tableData.rows.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/60">
                <tr>
                  {tableData.columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                    >
                      {columnLabel(column)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white dark:divide-gray-700 dark:bg-gray-800">
                {tableData.rows.map((row, index) => (
                  <tr key={String(row[tableData.columns[0]] || index)} className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20">
                    {tableData.columns.map((column) => (
                      <td key={column} className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                        {cellValue(column, row[column])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex min-h-72 items-center justify-center px-6 py-12 text-center">
              <div className="max-w-md">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400">
                  <TableProperties className="h-7 w-7" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">
                  {search ? 'No matching rows' : 'Schema ready — no rows yet'}
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  {search
                    ? 'Try a different search term or clear the current search.'
                    : 'Gameplay interactions will appear here after Phase 3 logging captures them.'}
                </p>
                {tableData?.columns && tableData.columns.length > 0 && (
                  <div className="mt-6">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                      Schema fields
                    </p>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {tableData.columns.map((column) => (
                        <code
                          key={column}
                          className="rounded-md border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"
                        >
                          {column}
                        </code>
                      ))}
                    </div>
                  </div>
                )}
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('')
                      setSearchInput('')
                      setPage(1)
                    }}
                    className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                  >
                    Clear search
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 text-sm text-gray-600 dark:border-gray-700 dark:text-gray-300 sm:flex-row sm:items-center sm:justify-between">
          <p>
            {tableData && tableData.total > 0
              ? `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, tableData.total)} of ${tableData.total.toLocaleString()}`
              : 'Showing 0 rows'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1 || tableLoading}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-700"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <span className="min-w-24 text-center tabular-nums">Page {page} of {totalPages}</span>
            <button
              type="button"
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              disabled={page >= totalPages || tableLoading}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-gray-300 px-3 font-medium hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-600 dark:hover:bg-gray-700"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
