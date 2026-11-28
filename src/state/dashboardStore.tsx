import React, { createContext, useContext, useMemo, useReducer } from 'react';
import {
  buildFilterCatalog,
  computeDashboardAnalytics,
  DEFAULT_GLOBAL_FILTER,
  hasActiveFilters,
  type DashboardAnalytics,
  type FilterOptionsCatalog,
  type FullhomeFilterMode,
  type FunnelStageFilter,
  type GlobalFilterState,
} from '@/data/aggregator';
import type { PeriodBasis, WorkbookDataset } from '@/data/schemas';

export type NavRoute =
  | 'overview'
  | 'regional'
  | 'jabar_focus'
  | 'accounts'
  | 'categories'
  | 'fullhome'
  | 'trends'
  | 'explorer'
  | 'audit';

interface DashboardState {
  route: NavRoute;
  sidebarCollapsed: boolean;
  filter: GlobalFilterState;
  selectedCategory: string | null;
  selectedAccountDetail: string | null;
  comparedAccounts: string[];
}

type Action =
  | { type: 'SET_ROUTE'; route: NavRoute }
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_PERIOD_BASIS'; basis: PeriodBasis }
  | { type: 'TOGGLE_PERIOD'; periode: string }
  | { type: 'SET_PERIODS'; periods: string[] }
  | { type: 'SET_GROUPS'; groups: string[] }
  | { type: 'SET_ACCOUNTS'; accounts: string[] }
  | { type: 'TOGGLE_ACCOUNT_FILTER'; akun: string }
  | { type: 'SET_PROVINSI'; provinsi: string | null }
  | { type: 'SET_KOTA'; kotaKab: string | null }
  | { type: 'SET_KECAMATAN'; kecamatan: string | null }
  | { type: 'SET_REGION_PATH'; provinsi: string | null; kotaKab: string | null; kecamatan: string | null }
  | { type: 'SET_CATEGORIES'; categories: string[] }
  | { type: 'TOGGLE_CATEGORY_FILTER'; kategori: string }
  | { type: 'SET_FULLHOME_FILTER'; mode: FullhomeFilterMode }
  | { type: 'SET_FUNNEL_STAGE'; stage: FunnelStageFilter }
  | { type: 'CLEAR_FILTERS' }
  | { type: 'SET_SELECTED_CATEGORY'; kategori: string | null }
  | { type: 'SET_SELECTED_ACCOUNT_DETAIL'; akun: string | null }
  | { type: 'TOGGLE_COMPARE_ACCOUNT'; akun: string };

const initialState: DashboardState = {
  route: 'overview',
  sidebarCollapsed: false,
  filter: DEFAULT_GLOBAL_FILTER,
  selectedCategory: 'Kitchen Set',
  selectedAccountDetail: null,
  comparedAccounts: ['HOME PUTRA INTERIOR', 'MEWAH INTERIOR', 'SAVOY INTERIOR'],
};

function reducer(state: DashboardState, action: Action): DashboardState {
  switch (action.type) {
    case 'SET_ROUTE':
      return { ...state, route: action.route };
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarCollapsed: !state.sidebarCollapsed };
    case 'SET_PERIOD_BASIS':
      return { ...state, filter: { ...state.filter, periodBasis: action.basis } };
    case 'TOGGLE_PERIOD': {
      const exists = state.filter.periods.includes(action.periode);
      const next = exists
        ? state.filter.periods.filter((p) => p !== action.periode)
        : [...state.filter.periods, action.periode].sort();
      return { ...state, filter: { ...state.filter, periods: next } };
    }
    case 'SET_PERIODS':
      return { ...state, filter: { ...state.filter, periods: action.periods } };
    case 'SET_GROUPS':
      return { ...state, filter: { ...state.filter, groups: action.groups } };
    case 'SET_ACCOUNTS':
      return { ...state, filter: { ...state.filter, accounts: action.accounts } };
    case 'TOGGLE_ACCOUNT_FILTER': {
      const exists = state.filter.accounts.includes(action.akun);
      const next = exists
        ? state.filter.accounts.filter((a) => a !== action.akun)
        : [...state.filter.accounts, action.akun];
      return { ...state, filter: { ...state.filter, accounts: next } };
    }
    case 'SET_PROVINSI':
      return {
        ...state,
        filter: {
          ...state.filter,
          provinsi: action.provinsi,
          kotaKab: null,
          kecamatan: null,
        },
      };
    case 'SET_KOTA':
      return {
        ...state,
        filter: {
          ...state.filter,
          kotaKab: action.kotaKab,
          kecamatan: null,
        },
      };
    case 'SET_KECAMATAN':
      return {
        ...state,
        filter: {
          ...state.filter,
          kecamatan: action.kecamatan,
        },
      };
    case 'SET_REGION_PATH':
      return {
        ...state,
        filter: {
          ...state.filter,
          provinsi: action.provinsi,
          kotaKab: action.kotaKab,
          kecamatan: action.kecamatan,
        },
      };
    case 'SET_CATEGORIES':
      return { ...state, filter: { ...state.filter, categories: action.categories } };
    case 'TOGGLE_CATEGORY_FILTER': {
      const exists = state.filter.categories.includes(action.kategori);
      const next = exists
        ? state.filter.categories.filter((c) => c !== action.kategori)
        : [...state.filter.categories, action.kategori];
      return { ...state, filter: { ...state.filter, categories: next } };
    }
    case 'SET_FULLHOME_FILTER':
      return { ...state, filter: { ...state.filter, fullhomeFilter: action.mode } };
    case 'SET_FUNNEL_STAGE':
      return { ...state, filter: { ...state.filter, funnelStage: action.stage } };
    case 'CLEAR_FILTERS':
      return { ...state, filter: DEFAULT_GLOBAL_FILTER };
    case 'SET_SELECTED_CATEGORY':
      return { ...state, selectedCategory: action.kategori };
    case 'SET_SELECTED_ACCOUNT_DETAIL':
      return { ...state, selectedAccountDetail: action.akun };
    case 'TOGGLE_COMPARE_ACCOUNT': {
      const exists = state.comparedAccounts.includes(action.akun);
      if (exists) {
        return {
          ...state,
          comparedAccounts: state.comparedAccounts.filter((a) => a !== action.akun),
        };
      }
      if (state.comparedAccounts.length >= 4) {
        return {
          ...state,
          comparedAccounts: [...state.comparedAccounts.slice(1), action.akun],
        };
      }
      return {
        ...state,
        comparedAccounts: [...state.comparedAccounts, action.akun],
      };
    }
    default:
      return state;
  }
}

interface DashboardContextValue {
  dataset: WorkbookDataset;
  onReplaceDataset: (next: WorkbookDataset, sourceLabel: string) => void;
  datasetSourceLabel: string;
  state: DashboardState;
  dispatch: React.Dispatch<Action>;
  catalog: FilterOptionsCatalog;
  analytics: DashboardAnalytics;
  filtersActive: boolean;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({
  dataset,
  datasetSourceLabel,
  onReplaceDataset,
  children,
}: {
  dataset: WorkbookDataset;
  datasetSourceLabel: string;
  onReplaceDataset: (next: WorkbookDataset, sourceLabel: string) => void;
  children: React.ReactNode;
}) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const catalog = useMemo(() => buildFilterCatalog(dataset), [dataset]);
  const analytics = useMemo(
    () => computeDashboardAnalytics(dataset, state.filter),
    [dataset, state.filter],
  );
  const filtersActive = useMemo(() => hasActiveFilters(state.filter), [state.filter]);

  const value = useMemo<DashboardContextValue>(
    () => ({
      dataset,
      datasetSourceLabel,
      onReplaceDataset,
      state,
      dispatch,
      catalog,
      analytics,
      filtersActive,
    }),
    [dataset, datasetSourceLabel, onReplaceDataset, state, catalog, analytics, filtersActive],
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard(): DashboardContextValue {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
}
