import React from "react";
import { useOutletContext } from "react-router-dom";

const withUser = (WrappedComponent) => {
  const WithUser = (props) => {
    const context = useOutletContext();
    const user = context?.user;

    return <WrappedComponent {...props} user={user} />;
  };

  return WithUser;
};

export { withUser };
