import React from "react";
import { HiGlobeAlt } from "react-icons/hi2";
import { FaSpinner } from "react-icons/fa";
import {
  loginWithGoogle,
  handleRedirectResult,
} from "@/modules/social/features/auth/services/authService";
import { withRouter } from "@/shared/hoc";
import { logError } from "@/shared/utils/logger";

class Login extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: null,
      error: null,
      redirectToReferrer: false,
    };
  }

  async componentDidMount() {
    this.setState({ loading: "google" });
    try {
      const user = await handleRedirectResult();
      if (user) {
        this.props.navigate("/accounts");
      } else {
        // No redirect result
      }
    } catch (err) {
      logError("[Login] Redirect result error", err);
    } finally {
      this.setState({ loading: null });
    }
  }

  handleLogin = async (useRedirect = false) => {
    // handleLogin called
    this.setState({ loading: "google", error: null });
    try {
      const user = await loginWithGoogle(useRedirect);
      if (user) {
        this.props.navigate("/accounts");
      } else {
        // Redirecting to Google...
      }
    } catch (err) {
      logError("[Login] Login error", err);
      this.setState({
        error: err.message || "Login failed. Please try again.",
      });
      this.setState({ loading: null });
    }
  };
  render() {
    const { loading, error } = this.state;
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full space-y-8">
          <div className="text-center">
            <div className="flex justify-center">
              <HiGlobeAlt className="w-16 h-16 text-blue-600" />
            </div>
            <h2 className="mt-6 text-3xl font-bold text-gray-900">SKIPLI</h2>
            <p className="mt-2 text-sm text-gray-600">
              Manage your social media accounts in one place
            </p>
          </div>
          <div className="mt-8 space-y-6 bg-white py-8 px-4 shadow sm:rounded-xl sm:px-10">
            {error && (
              <div
                className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded relative"
                role="alert"
              >
                <span className="block sm:inline">{error}</span>
              </div>
            )}
            <div className="space-y-4">
              <button
                onClick={() => this.handleLogin(false)}
                disabled={!!loading}
                className="w-full flex justify-center py-3 px-4 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading === "google" ? (
                  <FaSpinner className="w-5 h-5 animate-spin mr-2" />
                ) : (
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                {loading === "google"
                  ? "Connecting..."
                  : "Continue with Google (Popup)"}
              </button>

              <button
                onClick={() => this.handleLogin(true)}
                disabled={!!loading}
                className="w-full flex justify-center py-2 px-4 border border-blue-300 rounded-lg text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Or use Redirect Method (if popup blocked)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
const LoginWithContext = withRouter(Login);
export default LoginWithContext;
