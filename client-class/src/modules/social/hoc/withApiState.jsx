import React from "react";

import { toast } from "react-hot-toast";

const DEFAULT_SUCCESS_MESSAGE = "Operation completed successfully";
const DEFAULT_ERROR_MESSAGE = "An error occurred";

const withApiState =
  (options = {}) =>
  (WrappedComponent) => {
    const {
      showSuccessToast = false,
      showErrorToast = true,
      successMessage = DEFAULT_SUCCESS_MESSAGE,
      errorMessage = DEFAULT_ERROR_MESSAGE,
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

          if (customShowSuccessToast) {
            toast.success(customSuccessMessage || successMessage);
          }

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

          if (customShowErrorToast) {
            toast.error(errorMsg);
          }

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

const withApiCall =
  (apiFunction, options = {}) =>
  (WrappedComponent) =>
    withApiState(options)((props) => {
      const call = (...args) =>
        props.apiState.execute(() => apiFunction(...args), options);

      return <WrappedComponent {...props} apiCall={call} />;
    });

export { withApiState, withApiCall };
export default withApiState;
