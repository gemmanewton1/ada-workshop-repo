import { BrowserRouter as Router, Routes, Route, Link, Navigate, NavLink } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Auth from "./Views/Auth";
import Onboarding from "./Views/Onboarding";
import Nearby from "./Views/Nearby";
import Forums from "./Views/Forums";
import ForumDetail from "./Views/ForumDetail";
import Pals from "./Views/Pals";
import Profile from "./Views/Profile";
import NotFound from "./Views/NotFound";
import "./App.css";

function Shell() {
  const { user, loading } = useAuth();

  if (loading) return <p className="loader" aria-live="polite">Loading…</p>;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="app-header">
        <Link to="/" className="brand">Nearby</Link>
        <nav aria-label="Main">
          <NavLink to="/nearby">Nearby</NavLink>
          <NavLink to="/forums">Forums</NavLink>
          <NavLink to="/pals">Pals</NavLink>
          <NavLink to="/profile">Profile</NavLink>
        </nav>
      </header>

      <main id="main">
        <Routes>
          <Route path="/" element={<Navigate to={user ? "/nearby" : "/auth"} replace />} />
          <Route path="/auth" element={user ? <Navigate to="/nearby" replace /> : <Auth />} />
          <Route path="/onboarding" element={user ? <Onboarding /> : <Navigate to="/auth" replace />} />
          <Route path="/nearby" element={user ? <Nearby /> : <Navigate to="/auth" replace />} />
          <Route path="/forums" element={user ? <Forums /> : <Navigate to="/auth" replace />} />
          <Route path="/forums/:id" element={user ? <ForumDetail /> : <Navigate to="/auth" replace />} />
          <Route path="/pals" element={user ? <Pals /> : <Navigate to="/auth" replace />} />
          <Route path="/profile" element={user ? <Profile /> : <Navigate to="/auth" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer>
        Demo only. Rough location. No real safeguarding. No in-app chat. Free Vercel + Atlas.
      </footer>
    </div>
  );
}

const App = () => (
  <Router>
    <AuthProvider>
      <Shell />
    </AuthProvider>
  </Router>
);

export default App;
