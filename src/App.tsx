import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { AuthProvider } from './lib/AuthContext'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import Login from './pages/Login'
import Settings from './pages/Settings'
import VegetablesSettings from './pages/VegetablesSettings'
import Customers from './pages/Customers'
import NewOrder from './pages/NewOrder'
import Orders from './pages/Orders'
import HarvestLog from './pages/HarvestLog'
import Stock from './pages/Stock'
import Analytics from './pages/Analytics'
import Track from './pages/Track'
import CatchAVeggie from './minigame/CatchAVeggie'
import EasterEggGate from './minigame/EasterEggGate'

const SKETCH_UI = false
document.documentElement.classList.toggle('sketch', SKETCH_UI)

const ONE_DAY = 1000 * 60 * 60 * 24

// keep data for 1 minute before asking Supabase again
// gcTime must be as long as the saved copy (maxAge below)
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, gcTime: ONE_DAY, retry: 1 } },
})

// save the cache in the browser so a refresh (F5) shows data at once
const CACHE_KEY = 'bpm-cache'
const persister = createSyncStoragePersister({ storage: window.localStorage, key: CACHE_KEY })

// change this text when the shape of the data changes, so old saved copies are thrown away
const CACHE_VERSION = 'v2'

export default function App() {
  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: ONE_DAY, buster: CACHE_VERSION }}
    >
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* public pages */}
            <Route path="/track" element={<Track />} />
            <Route path="/login" element={<Login />} />

            {/* pages for logged in staff only */}
            <Route
              element={
                <RequireAuth>
                  <Layout />
                </RequireAuth>
              }
            >
              <Route index element={<Navigate to="/orders" replace />} />
              <Route path="/orders" element={<Orders />} />
              <Route path="/orders/new" element={<NewOrder />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/harvest" element={<HarvestLog />} />
              <Route path="/stock" element={<Stock />} />
              <Route path="/vegetables" element={<VegetablesSettings />} />

              {/* old addresses still work */}
              <Route path="/suppliers" element={<Navigate to="/harvest" replace />} />
              <Route path="/supplies" element={<Navigate to="/stock" replace />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<Settings />} />
              <Route
                path="/minigame"
                element={
                  <EasterEggGate>
                    <CatchAVeggie />
                  </EasterEggGate>
                }
              />

              {/* any other address: go to orders (login first if needed) */}
              <Route path="*" element={<Navigate to="/orders" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PersistQueryClientProvider>
  )
}
