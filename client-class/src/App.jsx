import React, { Component } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { logInfo } from "@/common/utils";
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from "@/common/constants/config";
import { logoutUser } from '@/features/auth/services/authService';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/firebase';

import Login from '@/pages/Login';
import Accounts from '@/pages/Accounts';
import Calendar from '@/pages/Calendar';
import Posts from '@/pages/Posts';
import PageInsights from '@/pages/PageInsights';
import GoogleCallback from '@/pages/GoogleCallback';
import AISettings from '@/pages/AISettings';
import ProtectedRoute from '@/components/ProtectedRoute';
import MainLayout from '@/components/layout/MainLayout';

const LayoutWrapper = ({ onLogout, user }) => (
  <MainLayout onLogout={onLogout} user={user}>
    <Outlet context={{ user }} />
  </MainLayout>
);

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
        const fbAccessToken = localStorage.getItem('fbAccessToken');
        const userWithToken = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          fbAccessToken: fbAccessToken
        };
        this.setState({ user: userWithToken, isLoading: false });
      } else {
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
      logInfo('Logout', SUCCESS_MESSAGES.LOGOUT_SUCCESS);
    } catch {
      alert(ERROR_MESSAGES.LOGOUT_FAILED);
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
      <Router>
        <Routes>
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/accounts" />} />
          <Route path="/auth/google/callback" element={<GoogleCallback />} />

          <Route
            element={
              <ProtectedRoute user={user}>
                <LayoutWrapper onLogout={this.handleLogout} user={user} />
              </ProtectedRoute>
            }
          >
            <Route path="/posts" element={<Posts />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/accounts/:accountId" element={<PageInsights />} />
            <Route path="/accounts/:accountId/posts" element={<Posts />} />
            <Route path="/ai-settings" element={<AISettings />} />
            <Route path="/" element={<Navigate to="/accounts" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Router>
    );
  }
}

export default App;
