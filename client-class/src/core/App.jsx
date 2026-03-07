import React, { Component } from "react";
import {
  BrowserRouter as Router,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { onAuthStateChanged } from "firebase/auth";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { Toaster, toast } from "react-hot-toast";

import {
  Accounts,
  SocialCalendar,
  FacebookCallback,
  GoogleCallback,
  Insights,
  Library,
  Login,
  PostManagement,
  ProtectedRoute,
  Settings,
  TikTokCallback,
} from "@/modules/social";
import { logoutUser } from "../modules/social/services/authService";
import MainLayout from "../modules/social/features/shared/layout/MainLayout";
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from "../modules/social/constants/config";
import { logInfo } from "../modules/social/utils";

import { auth } from "./firebase";

const TOAST_DURATION_MS = 4000;
const ERROR_TOAST_DURATION_MS = 5000;
const NO_PADDING_ROUTES = ["/library"];

const TOAST_OPTIONS = {
  duration: TOAST_DURATION_MS,
  style: {
    background: "#fff",
    color: "#0f172a",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
    fontSize: "14px",
    fontWeight: "500",
    padding: "12px 16px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  },
  success: {
    style: {
      borderColor: "#10b981",
      background: "#f0fdf4",
    },
    iconTheme: { primary: "#10b981", secondary: "#fff" },
  },
  error: {
    style: {
      borderColor: "#ef4444",
      background: "#fef2f2",
    },
    iconTheme: { primary: "#ef4444", secondary: "#fff" },
    duration: ERROR_TOAST_DURATION_MS,
  },
};

const buildUserWithToken = (user, fbAccessToken) => ({
  uid: user.uid,
  email: user.email,
  displayName: user.displayName,
  photoURL: user.photoURL,
  fbAccessToken,
  getIdToken: (forceRefresh) => user.getIdToken(forceRefresh),
});

const LayoutWrapper = ({ onLogout, user }) => {
  const location = useLocation();
  const noPadding = NO_PADDING_ROUTES.includes(location.pathname);

  return (
    <MainLayout onLogout={onLogout} user={user} noPadding={noPadding}>
      <Outlet context={{ user }} />
    </MainLayout>
  );
};

class App extends Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      isLoading: true,
    };
  }

  componentDidMount() {
    this.unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      if (user) {
        localStorage.setItem("fb_user_id", user.uid);
        const fbAccessToken = localStorage.getItem("fbAccessToken");
        this.setState({ user: buildUserWithToken(user, fbAccessToken), isLoading: false });
      } else {
        localStorage.removeItem("fb_user_id");
        this.setState({ user: null, isLoading: false });
      }
    });
  }

  componentWillUnmount() {
    if (this.unsubscribeAuth) {
      this.unsubscribeAuth();
    }
  }

  handleLogout = async () => {
    try {
      await logoutUser();
      logInfo("Logout", SUCCESS_MESSAGES.LOGOUT_SUCCESS);
    } catch {
      toast.error(ERROR_MESSAGES.LOGOUT_FAILED);
    }
  };

  render() {
    const { user, isLoading } = this.state;

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="text-center">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 font-medium">Loading...</p>
          </div>
        </div>
      );
    }

    return (
      <DndProvider backend={HTML5Backend}>
        <Toaster position="top-right" toastOptions={TOAST_OPTIONS} />
        <Router>
          <Routes>
            <Route
              path="/login"
              element={!user ? <Login /> : <Navigate to="/accounts" />}
            />
            <Route
              path="/auth/facebook/callback"
              element={<FacebookCallback />}
            />
            <Route path="/auth/google/callback" element={<GoogleCallback />} />
            <Route path="/auth/tiktok/callback" element={<TikTokCallback />} />

            <Route
              element={
                <ProtectedRoute user={user}>
                  <LayoutWrapper onLogout={this.handleLogout} user={user} />
                </ProtectedRoute>
              }
            >
              <Route path="/posts" element={<PostManagement />} />
              <Route path="/calendar" element={<SocialCalendar />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/insights" element={<Insights />} />
              <Route
                path="/insights/:accountId"
                element={<Insights />}
              />
              <Route
                path="/insights/:accountId/:tab"
                element={<Insights />}
              />
              <Route path="/accounts/:accountId/posts" element={<PostManagement />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/library" element={<Library />} />
              <Route path="/" element={<Navigate to="/accounts" />} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </Router>
      </DndProvider>
    );
  }
}

export default App;
