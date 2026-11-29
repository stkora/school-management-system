import React, { useEffect, useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useDispatch, useSelector } from 'react-redux';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { CircularProgress, ThemeProvider } from '@mui/material';
import theme from './theme';
import { auth } from './config/firebase';
import apiClient from './config/apiClient';
import { authLogout, authSuccess } from './redux/userRelated/userSlice';
import Homepage from './pages/Homepage';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import LoginPage from './pages/LoginPage';
import AdminRegisterPage from './pages/admin/AdminRegisterPage';
import ChooseUser from './pages/ChooseUser';
import PortalRegisterPage from './pages/PortalRegisterPage';

const App = () => {
  const dispatch = useDispatch();
  const { currentRole } = useSelector(state => state.user);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        dispatch(authLogout());
        setAuthReady(true);
        return;
      }

      try {
        const { data } = await apiClient.get('/Auth/Profile');
        dispatch(authSuccess(data));
      } catch {
          await signOut(auth);
          dispatch(authLogout());
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, [dispatch]);

  if (!authReady) {
    return <CircularProgress sx={{ position: 'fixed', top: '50%', left: '50%' }} />;
  }

  return (
    <ThemeProvider theme={theme}>
      <Router>
      {currentRole === null &&
        <Routes>
          <Route path="/" element={<Homepage />} />
          <Route path="/choose" element={<ChooseUser visitor="normal" />} />
          <Route path="/chooseasguest" element={<ChooseUser visitor="guest" />} />

          <Route path="/Adminlogin" element={<LoginPage role="Admin" />} />
          <Route path="/Studentlogin" element={<LoginPage role="Student" />} />
          <Route path="/Teacherlogin" element={<LoginPage role="Teacher" />} />

          <Route path="/Adminregister" element={<AdminRegisterPage />} />
          <Route path="/register" element={<PortalRegisterPage />} />

          <Route path='*' element={<Navigate to="/" />} />
        </Routes>}

      {currentRole === "Admin" &&
        <>
          <AdminDashboard />
        </>
      }

      {currentRole === "Student" &&
        <>
          <StudentDashboard />
        </>
      }

      {currentRole === "Teacher" &&
        <>
          <TeacherDashboard />
        </>
      }
      </Router>
    </ThemeProvider>
  )
}

export default App