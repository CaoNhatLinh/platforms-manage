const compose = (...hocs) => {
  if (hocs.length === 0) {
    return (Component) => Component;
  }

  if (hocs.length === 1) {
    return hocs[0];
  }

  return (Component) => hocs.reduceRight((acc, hoc) => hoc(acc), Component);
};

const getDisplayName = (hocName, Component) =>
  `${hocName}(${Component.displayName || Component.name || 'Component'})`;

export { compose, getDisplayName };
export default compose;
