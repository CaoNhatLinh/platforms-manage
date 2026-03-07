import React, { Component } from "react";

import { logError } from "../utils/logger";
import { accountHealthService } from "../services/accountHealthService";

const DEFAULT_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const withAccountHealth = (WrappedComponent, options = {}) => {
  const {
    autoRefresh = false,
    refreshInterval = DEFAULT_REFRESH_INTERVAL_MS,
    singleAccount = false,
  } = options;

  return class WithAccountHealth extends Component {
    constructor(props) {
      super(props);
      this.state = {
        healthSummary: null,
        isLoading: false,
        error: null,
      };
      this.intervalId = null;
    }

    componentDidMount() {
      this.fetchHealth();

      if (autoRefresh && refreshInterval > 0) {
        this.intervalId = setInterval(() => {
          this.fetchHealth();
        }, refreshInterval);
      }
    }

    componentWillUnmount() {
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    }

    fetchHealth = async () => {
      this.setState({ isLoading: true, error: null });

      try {
        const data =
          singleAccount && this.props.accountId
            ? await accountHealthService.checkAccountHealth(
                this.props.accountId,
              )
            : await accountHealthService.checkAllHealth();

        this.setState({
          healthSummary: data,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        logError("[withAccountHealth] Failed to fetch health", error);
        this.setState({
          isLoading: false,
          error,
        });
      }
    };

    refreshToken = async (accountId) => {
      try {
        const result = await accountHealthService.refreshToken(accountId);

        if (result.success) {
          await this.fetchHealth();
        }

        return result;
      } catch (error) {
        logError("[withAccountHealth] Failed to refresh token", error);
        throw error;
      }
    };

    render() {
      const { healthSummary, isLoading, error } = this.state;

      const accountHealth = {
        healthSummary,
        accounts: healthSummary?.accounts || [],
        total: healthSummary?.total || 0,
        healthy: healthSummary?.healthy || 0,
        warning: healthSummary?.warning || 0,
        error: healthSummary?.error || 0,
        disconnected: healthSummary?.disconnected || 0,
      };

      const accountHealthActions = {
        refresh: this.fetchHealth,
        refreshToken: this.refreshToken,
      };

      return (
        <WrappedComponent
          {...this.props}
          accountHealth={accountHealth}
          accountHealthActions={accountHealthActions}
          accountHealthLoading={isLoading}
          accountHealthError={error}
        />
      );
    }
  };
};

export { withAccountHealth };
export default withAccountHealth;
