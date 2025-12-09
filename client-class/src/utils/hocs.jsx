import React from 'react';
import { useNavigate, useLocation, useParams, useSearchParams, useOutletContext } from 'react-router-dom';
export const withRouter = (Component) => {
    return (props) => {
        const navigate = useNavigate();
        const location = useLocation();
        const params = useParams();
        const [searchParams] = useSearchParams();
        return (
            <Component
                {...props}
                navigate={navigate}
                location={location}
                params={params}
                searchParams={searchParams}
            />
        );
    };
};
export const withUser = (Component) => {
    return (props) => {
        const context = useOutletContext();
        const user = context?.user || props.user;
        return <Component {...props} user={user} />;
    };
};
