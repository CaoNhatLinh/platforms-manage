/**
 * withAccountHealth HOC
 *
 * Higher-Order Component để inject account health data vào Class Components
 * Pattern: Similar to withRouter, withUser
 */

import React, { Component } from "react";
import { accountHealthService } from "../services/accountHealthService";
import { logError } from "@/shared/utils/logger";

/**
 * HOC Options
 * @typedef {Object} WithAccountHealthOptions
 * @property {boolean} autoRefresh - Enable auto-refresh (default: false)
 * @property {number} refreshInterval - Interval in ms (default: 5 minutes)
 * @property {boolean} singleAccount - Monitor single account only (default: false)
 */

/**
 * withAccountHealth HOC
 *
 * @param {Component} WrappedComponent - Component cần inject health data
 * @param {WithAccountHealthOptions} options - Configuration options
 * @returns {Component} Enhanced component với health props
 *
 * Props được inject:
 * - accountHealth: {healthSummary, accounts, total, healthy, warning, error}
 * - accountHealthActions: {refresh, refreshToken}
 * - accountHealthLoading: boolean
 * - accountHealthError: Error | null
 */
export function withAccountHealth(WrappedComponent, options = {}) {
  const {
    autoRefresh = false,
    refreshInterval = 5 * 60 * 1000, // 5 phút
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
      // Initial fetch
      this.fetchHealth();

      // Setup auto-refresh
      if (autoRefresh && refreshInterval > 0) {
        this.intervalId = setInterval(() => {
          this.fetchHealth();
        }, refreshInterval);
      }
    }

    componentWillUnmount() {
      // Cleanup interval
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
    }

    /**
     * Fetch health data
     */
    fetchHealth = async () => {
      this.setState({ isLoading: true, error: null });

      try {
        let data;

        if (singleAccount && this.props.accountId) {
          // Single account health check
          data = await accountHealthService.checkAccountHealth(
            this.props.accountId,
          );
        } else {
          // All accounts health check
          data = await accountHealthService.checkAllHealth();
        }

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

    /**
     * Refresh token for account
     */
    refreshToken = async (accountId) => {
      try {
        const result = await accountHealthService.refreshToken(accountId);

        // Refresh health data nếu thành công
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

      // Prepare injected props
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
}

export default withAccountHealth;
