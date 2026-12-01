import type { ReactNode } from "react"
import { BrowserRouter, Routes, Route } from "react-router-dom"
import { AuthProvider, useAuth } from "./AuthContext"
import { CommandPaletteProvider } from "./CommandPaletteContext"
import Navbar from "./Navbar"
import Home from "./pages/Home"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Search from "./pages/Search"
import Browse from "./pages/Browse"
import GameDetail from "./pages/GameDetail"
import Library from "./pages/Library"
import NotFound from "./pages/NotFound"
import ProtectedRoute from "./ProtectedRoute"
import Diary from "./pages/Diary"
import Profile from "./pages/Profile"
import Lists from "./pages/Lists"
import ListDetail from "./pages/ListDetail"
import PublicProfile from "./pages/PublicProfile"

// Leaves room for the floating mobile tab bar (shown only when signed in).
function Main({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  return <main className={user ? "pb-[110px] md:pb-0" : ""}>{children}</main>
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CommandPaletteProvider>
          <Navbar />
          <Main>
          <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/search" element={<Search />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/game/:id" element={<GameDetail />} />
          <Route path="/u/:username" element={<PublicProfile />} />
          <Route
            path="/library"
            element={
              <ProtectedRoute>
                <Library />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/diary"
            element={
              <ProtectedRoute>
                <Diary />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lists"
            element={
              <ProtectedRoute>
                <Lists />
              </ProtectedRoute>
            }
          />
          <Route
            path="/lists/:id"
            element={
              <ProtectedRoute>
                <ListDetail />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
          </Routes>
          </Main>
        </CommandPaletteProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
