import { useEffect } from 'react';
import Navbar from './components/Navbar';
import AppRoute from './routes/AppRoute';
import { useDispatch } from 'react-redux';
import { axiosInstance } from './config/axiosInstance';
import { setUser } from './store/features/authSlice';

const App = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    const getCurrentUser = async () => {
      try {
        const me = await axiosInstance.get("/auth/me");

      if (me?.data?.user) {
          dispatch(setUser(me.data.user));
        }
      } catch (err) {
        if (err.response?.status === 401) {
          console.log("User is not logged in");
        } else {
          console.error("Error fetching current user:", err);
        }
      }
    };

    getCurrentUser();
  }, [dispatch]);

  return (
    <div>
      <Navbar />
      <AppRoute />
    </div>
  );
};

export default App;