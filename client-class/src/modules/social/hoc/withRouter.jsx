import React from "react";
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";

const withRouter = (WrappedComponent) => {
  const WithRouter = (props) => {
    const params = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();

    return (
      <WrappedComponent
        {...props}
        params={params}
        navigate={navigate}
        location={location}
        searchParams={searchParams}
        setSearchParams={setSearchParams}
      />
    );
  };

  return WithRouter;
};

export { withRouter };
