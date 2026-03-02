import React from "react";
import { toast } from "react-hot-toast";

/**
 * withApiState - Higher-Order Component for managing API call states
 * Provides loading states, error handling, and success feedback to wrapped components
 *
 * @param {Object} options - Configuration options
 * @param {boolean} options.showSuccessToast - Whether to show success toast
 * @param {boolean} options.showErrorToast - Whether to show error toast
 * @param {string} options.successMessage - Default success message
 * @param {string} options.errorMessage - Default error message
 * @returns {Function} - HOC function
 */
export const withApiState =
  (options = {}) =>
  (WrappedComponent) => {
    const {
      showSuccessToast = false,
      showErrorToast = true,
      successMessage = "Operation completed successfully",
      errorMessage = "An error occurred",
    } = options;

    return class WithApiState extends React.Component {
      constructor(props) {
        super(props);
        this.state = {
          loading: false,
          error: null,
          data: null,
          success: false,
        };
      }

      execute = async (apiCall, config = {}) => {
        const {
          successMessage: customSuccessMessage,
          errorMessage: customErrorMessage,
          showSuccessToast: customShowSuccessToast = showSuccessToast,
          showErrorToast: customShowErrorToast = showErrorToast,
          onSuccess,
          onError,
          transformData,
        } = config;

        this.setState({
          loading: true,
          error: null,
          success: false,
        });

        try {
          const response = await apiCall();

          // Check response validation
          if (!response.success) {
            throw new Error(response.message || errorMessage);
          }

          const data = transformData
            ? transformData(response.data)
            : response.data;

          this.setState({
            loading: false,
            error: null,
            data,
            success: true,
          });

          // Show success feedback
          if (customShowSuccessToast) {
            toast.success(customSuccessMessage || successMessage);
          }

          // Call success callback
          if (onSuccess) {
            onSuccess(data, response);
          }

          return { success: true, data };
        } catch (error) {
          const errorMsg = error.message || customErrorMessage || errorMessage;

          this.setState({
            loading: false,
            error: errorMsg,
            data: null,
            success: false,
          });

          // Show error feedback
          if (customShowErrorToast) {
            toast.error(errorMsg);
          }

          // Call error callback
          if (onError) {
            onError(error, errorMsg);
          }

          return { success: false, error: errorMsg };
        }
      };

      reset = () => {
        this.setState({
          loading: false,
          error: null,
          data: null,
          success: false,
        });
      };

      setLoading = (loading) => {
        this.setState({ loading });
      };

      setError = (error) => {
        this.setState({
          error,
          loading: false,
          success: false,
        });
      };

      setData = (data) => {
        this.setState({
          data,
          error: null,
          loading: false,
          success: true,
        });
      };

      render() {
        const apiState = {
          loading: this.state.loading,
          error: this.state.error,
          data: this.state.data,
          success: this.state.success,
          execute: this.execute,
          reset: this.reset,
          setLoading: this.setLoading,
          setError: this.setError,
          setData: this.setData,
        };

        return <WrappedComponent {...this.props} apiState={apiState} />;
      }
    };
  };

/**
 * withApiCall - Simplified HOC for single API calls with automatic state management
 *
 * @param {Function} apiFunction - The API function to call
 * @param {Object} options - Configuration options
 * @returns {Function} - HOC function
 */
export const withApiCall =
  (apiFunction, options = {}) =>
  (WrappedComponent) => {
    return withApiState(options)((props) => {
      const call = (...args) => {
        return props.apiState.execute(() => apiFunction(...args), options);
      };

      return <WrappedComponent {...props} apiCall={call} />;
    });
  };

export default withApiState;
