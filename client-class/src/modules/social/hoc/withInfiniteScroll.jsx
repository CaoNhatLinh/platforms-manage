import React from "react";

import PropTypes from "prop-types";

const DEFAULT_ROOT_MARGIN = "200px";
const DEFAULT_THRESHOLD = 0.1;

const withInfiniteScroll = (Component, options = {}) => {
  class WithInfiniteScroll extends React.Component {
    constructor(props) {
      super(props);
      this.observer = null;
      this.loaderNode = null;
    }

    setLoaderRef = (node) => {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }

      this.loaderNode = node;

      if (node) {
        this.observer = new IntersectionObserver(this.handleIntersection, {
          root: null,
          rootMargin: options.rootMargin || DEFAULT_ROOT_MARGIN,
          threshold: options.threshold || DEFAULT_THRESHOLD,
        });
        this.observer.observe(node);
      }
    };

    handleIntersection = (entries) => {
      const target = entries[0];

      if (target.isIntersecting && this.shouldLoadMore()) {
        if (typeof this.props.onLoadMore === "function") {
          this.props.onLoadMore();
        }
      }
    };

    shouldLoadMore = () => {
      const { hasMore, isLoading, isLoadingMore } = this.props;
      return hasMore && !isLoading && !isLoadingMore;
    };

    componentWillUnmount() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    }

    componentDidUpdate(prevProps) {
      const { isLoadingMore, hasMore } = this.props;

      if (prevProps.isLoadingMore && !isLoadingMore && hasMore) {
        if (this.observer && this.loaderNode) {
          this.observer.unobserve(this.loaderNode);
          this.observer.observe(this.loaderNode);
        }
      }
    }

    render() {
      return <Component {...this.props} setLoaderRef={this.setLoaderRef} />;
    }
  }

  WithInfiniteScroll.displayName = `WithInfiniteScroll(${Component.displayName || Component.name || "Component"})`;

  WithInfiniteScroll.propTypes = {
    hasMore: PropTypes.bool.isRequired,
    isLoading: PropTypes.bool.isRequired,
    isLoadingMore: PropTypes.bool.isRequired,
    onLoadMore: PropTypes.func.isRequired,
  };

  return WithInfiniteScroll;
};

export { withInfiniteScroll };
export default withInfiniteScroll;
