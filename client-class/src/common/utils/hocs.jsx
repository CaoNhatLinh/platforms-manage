/* eslint-disable no-unused-vars */
/**
 * Higher-Order Components (HOCs)
 * Class component compatible HOCs with router support
 */

import React, { Component } from 'react';
import { useParams, useNavigate, useLocation, useOutletContext } from 'react-router-dom';

/**
 * HOC to inject React Router v6 props into class components
 * Wraps class component with function component that uses hooks
 * Usage: export default withRouter(MyClassComponent);
 */
export const withRouter = (WrappedComponent) => {
    return (props) => {
        const params = useParams();
        const navigate = useNavigate();
        const location = useLocation();

        return (
            <WrappedComponent
                {...props}
                params={params}
                navigate={navigate}
                location={location}
            />
        );
    };
};

/**
 * HOC to inject user from Outlet context
 * Usage: export default withUser(MyComponent);
 */
export const withUser = (WrappedComponent) => {
    return (props) => {
        // Lấy user từ Outlet context được truyền từ LayoutWrapper
        const context = useOutletContext();
        const user = context?.user;

        return <WrappedComponent {...props} user={user} />;
    };
};

