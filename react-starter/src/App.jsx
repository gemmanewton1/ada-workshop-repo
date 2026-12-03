import { BrowserRouter as Router, Routes, Route, Link, Navigate, NavLink } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Auth from "./Views/Auth";
import Onboarding from "./Views/Onboarding";
import Nearby from "./Views/Nearby";
import Forums from "./Views/Forums";
import ForumDetail from "./Views/ForumDetail";
import Pals from "./Views/Pals";
import Profile from "./Views/Profile";
import UserProfile from "./Views/UserProfile";
import NotFound from "./Views/NotFound";
import Avatar from "./Components/Avatar";
import BrandMark from "./Components/BrandMark";
import "./App.css";

function Header({ user }) {
  return (
    <header className="app-header">
      <div className="header-inner">
        <Link to="/" className="brand" aria-label="Nearby home">
          <BrandMark />
          <span className="brand-name">Nearby</span>
        </Link>

        {user ? (
          <>
            <nav className="main-nav" aria-label="Main">
              <NavLink to="/nearby">Nearby</NavLink>
              <NavLink to="/forums">Forums</NavLink>
              <NavLink to="/pals">Pals</NavLink>
              <NavLink to="/profile">Profile</NavLink>
            </nav>
            <NavLink
              to="/profile"
              className="user-chip"
              aria-label={`Your profile, ${user.displayName}`}
            >
              <Avatar config={user.avatar} size={22} label={`${user.displayName} avatar`} />
              <span className="user-chip-name">{user.displayName}</span>
            </NavLink>
          </>
        ) : (
          <nav className="main-nav" aria-label="Account">
            <NavLink to="/auth">Log in</NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}

function Shell() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="app-loading">
        <BrandMark size={28} />
        <p className="loader" aria-live="polite">Loading…</p>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <Header user={user} />

      <main id="main" className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to={user ? (user.area?.label ? "/nearby" : "/onboarding") : "/auth"} replace />} />
          <Route path="/auth" element={user ? <Navigate to={user.area?.label ? "/nearby" : "/onboarding"} replace /> : <Auth />} />
          <Route path="/onboarding" element={user ? <Onboarding /> : <Navigate to="/auth" replace />} />
          <Route path="/nearby" element={user ? <Nearby /> : <Navigate to="/auth" replace />} />
          <Route path="/forums" element={user ? <Forums /> : <Navigate to="/auth" replace />} />
          <Route path="/forums/:id" element={user ? <ForumDetail /> : <Navigate to="/auth" replace />} />
          <Route path="/pals" element={user ? <Pals /> : <Navigate to="/auth" replace />} />
          <Route path="/profile" element={user ? <Profile /> : <Navigate to="/auth" replace />} />
          <Route path="/users/:id" element={user ? <UserProfile /> : <Navigate to="/auth" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="app-footer">
        <p>Nearby</p>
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
