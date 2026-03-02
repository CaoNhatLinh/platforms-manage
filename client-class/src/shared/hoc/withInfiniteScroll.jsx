import React from "react";
import PropTypes from "prop-types";

/**
 * Higher-Order Component for Infinite Scroll functionality
 *
 * Provides automatic infinite scroll capability using IntersectionObserver API.
 * Eliminates code duplication across components with pagination.
 *
 * @param {React.ComponentType} Component - Component to enhance with infinite scroll
 * @param {Object} options - Configuration options
 * @param {string} options.rootMargin - Distance before trigger (default: '200px')
 * @param {number} options.threshold - Intersection threshold (default: 0.1)
 * @returns {React.ComponentType} Enhanced component with infinite scroll
 *
 * @example
 * // Basic usage:
 * class PostsList extends Component {
 *   render() {
 *     return (
 *       <div>
 *         {this.props.posts.map(post => <PostCard key={post.id} {...post} />)}
 *         <div ref={this.props.setLoaderRef}>Loading...</div>
 *       </div>
 *     );
 *   }
 * }
 *
 * export default withInfiniteScroll(PostsList);
 *
 * // In parent component:
 * <PostsList
 *   posts={posts}
 *   hasMore={hasMore}
 *   isLoading={isLoading}
 *   isLoadingMore={isLoadingMore}
 *   onLoadMore={this.loadMorePosts}
 * />
 */
export function withInfiniteScroll(Component, options = {}) {
  class WithInfiniteScroll extends React.Component {
    constructor(props) {
      super(props);
      this.observer = null;
      this.loaderNode = null;
    }

    /**
     * Set the loader element ref and observe it
     * @param {HTMLElement} node - DOM node to observe
     */
    setLoaderRef = (node) => {
      // Cleanup existing observer
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }

      this.loaderNode = node;

      // Create new observer if node exists
      if (node) {
        this.observer = new IntersectionObserver(this.handleIntersection, {
          root: null,
          rootMargin: options.rootMargin || "200px",
          threshold: options.threshold || 0.1,
        });
        this.observer.observe(node);
      }
    };

    /**
     * Handle intersection event
     * @param {IntersectionObserverEntry[]} entries
     */
    handleIntersection = (entries) => {
      const target = entries[0];

      if (target.isIntersecting && this.shouldLoadMore()) {
        // Call parent's load more handler
        if (typeof this.props.onLoadMore === "function") {
          this.props.onLoadMore();
        }
      }
    };

    /**
     * Determine if more items should be loaded
     * @returns {boolean}
     */
    shouldLoadMore = () => {
      const { hasMore, isLoading, isLoadingMore } = this.props;
      return hasMore && !isLoading && !isLoadingMore;
    };

    /**
     * Cleanup observer on unmount
     */
    componentWillUnmount() {
      if (this.observer) {
        this.observer.disconnect();
        this.observer = null;
      }
    }

    /**
     * Re-observe after loading completes to check if more content is needed
     */
    componentDidUpdate(prevProps) {
      const { isLoadingMore, hasMore } = this.props;

      // If loading just finished and we still have more items
      if (prevProps.isLoadingMore && !isLoadingMore && hasMore) {
        // Re-observe to check if the loaded content pushed the loader out of view
        // If not, it will trigger another load automatically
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
}

export default withInfiniteScroll;
