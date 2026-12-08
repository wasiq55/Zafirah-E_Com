import { useSelector } from "react-redux";
import { Navigate } from "react-router";

const ProtectedRoute = ({ children }) => {
  const { user, isLoggedIn, isLoading } = useSelector((state) => state.auth);

  if (isLoading) return <p>Loading...</p>;

  if (!isLoggedIn || !user) return <Navigate to="/auth" replace />;

  return children;
};

export default ProtectedRoute;
