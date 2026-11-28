import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Grid,
  Paper,
  Box,
  Container,
  CircularProgress,
  Backdrop,
  Typography,
} from '@mui/material';
import { AccountCircle, School, Group } from '@mui/icons-material';
import styled from 'styled-components';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser } from '../redux/userRelated/userHandle';
import Popup from '../components/Popup';
import AnimatedSchoolScene from '../components/AnimatedSchoolScene';

const ChooseUser = ({ visitor }) => {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const password = "zxc"

  const { status, currentUser, currentRole } = useSelector(state => state.user);;

  const [loader, setLoader] = useState(false)
  const [showPopup, setShowPopup] = useState(false);
  const [message, setMessage] = useState("");

  const navigateHandler = (user) => {
    if (user === "Admin") {
      if (visitor === "guest") {
        const email = "yogendra@12"
        const fields = { email, password }
        setLoader(true)
        dispatch(loginUser(fields, user))
      }
      else {
        navigate('/Adminlogin');
      }
    }

    else if (user === "Student") {
      if (visitor === "guest") {
        const rollNum = "1"
        const studentName = "Dipesh Awasthi"
        const fields = { rollNum, studentName, password }
        setLoader(true)
        dispatch(loginUser(fields, user))
      }
      else {
        navigate('/Studentlogin');
      }
    }

    else if (user === "Teacher") {
      if (visitor === "guest") {
        const email = "tony@12"
        const fields = { email, password }
        setLoader(true)
        dispatch(loginUser(fields, user))
      }
      else {
        navigate('/Teacherlogin');
      }
    }
  }

  useEffect(() => {
    if (status === 'success' || currentUser !== null) {
      if (currentRole === 'Admin') {
        navigate('/Admin/dashboard');
      }
      else if (currentRole === 'Student') {
        navigate('/Student/dashboard');
      } else if (currentRole === 'Teacher') {
        navigate('/Teacher/dashboard');
      }
    }
    else if (status === 'error') {
      setLoader(false)
      setMessage("Network Error")
      setShowPopup(true)
    }
  }, [status, currentRole, navigate, currentUser]);

  return (
    <StyledContainer>
      <AnimatedSchoolScene />
      <Container sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ mb: 4, textAlign: 'center', color: 'white' }}>
          <Typography component="h1" variant="h4" fontWeight={700} gutterBottom>
            Choose your account
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.78)' }}>
            Sign in to the workspace that matches your role.
          </Typography>
        </Box>
        <Grid container spacing={{ xs: 2, sm: 2.5 }} justifyContent="center">
          <Grid item xs={12} sm={6} md={4}>
            <StyledPaper component="button" type="button" onClick={() => navigateHandler("Admin")} elevation={3}>
            <IconTile>
                <AccountCircle fontSize="large" />
            </IconTile>
              <StyledTypography>Admin</StyledTypography>
              Manage classes, students, teachers, and school information.
            </StyledPaper>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <StyledPaper component="button" type="button" onClick={() => navigateHandler("Student")} elevation={3}>
            <IconTile>
                <School fontSize="large" />
            </IconTile>
              <StyledTypography>Student</StyledTypography>
              View subjects, attendance, and academic progress.
            </StyledPaper>
          </Grid>
          <Grid item xs={12} sm={6} md={4}>
            <StyledPaper component="button" type="button" onClick={() => navigateHandler("Teacher")} elevation={3}>
            <IconTile>
                <Group fontSize="large" />
            </IconTile>
              <StyledTypography>Teacher</StyledTypography>
              Manage classes, attendance, and student performance.
            </StyledPaper>
          </Grid>
        </Grid>
      </Container>
      <Backdrop
        sx={{ color: '#fff', zIndex: (theme) => theme.zIndex.drawer + 1 }}
        open={loader}
      >
        <CircularProgress color="inherit" />
        Please Wait
      </Backdrop>
      <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
    </StyledContainer>
  );
};

export default ChooseUser;

const StyledContainer = styled.div`
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 12%, rgba(99, 102, 241, 0.38), transparent 25rem),
    linear-gradient(135deg, #111827 0%, #1e293b 55%, #172554 100%);
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  justify-content: center;
  align-items: center;
  box-sizing: border-box;
  padding: clamp(1.25rem, 5vw, 3rem) 1rem;
`;

const IconTile = styled(Box)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin-bottom: 1rem;
  border: 1px solid rgba(127, 86, 218, 0.13);
  border-radius: 20px;
  background: linear-gradient(145deg, #f3edff, #ece9ff);
  color: #6941c6;
  transition: transform 180ms ease, background-color 180ms ease;
`;

const StyledPaper = styled(Paper)`
  padding: clamp(1.4rem, 3vw, 2rem);
  width: 100%;
  min-height: 240px;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 22px;
  font: inherit;
  line-height: 1.6;
  text-align: center;
  background: rgba(255, 255, 255, 0.97);
  color: #777487;
  cursor:pointer;
  box-shadow: 0 16px 38px rgba(13, 9, 29, 0.2);
  transition: background-color 180ms ease, color 180ms ease, transform 180ms ease, box-shadow 180ms ease;
  transform-style: preserve-3d;

  &:hover {
    transform: perspective(900px) rotateX(1.5deg) rotateY(-1.5deg) translateY(-5px);
    background: #fff;
    color: #555166;
    box-shadow: 0 24px 46px rgba(13, 9, 29, 0.28);

    ${IconTile} {
      transform: scale(1.06);
      background: #e9e1ff;
    }
  }

  &:active {
    transform: perspective(900px) translateY(-1px) scale(0.995);
  }

  &:focus-visible {
    outline: 3px solid #c7b6ff;
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;

    &:hover {
      transform: none;
    }
  }
`;

const StyledTypography = styled.h2`
  margin-bottom: 0.55rem;
  color: #29233d;
  font-size: 1.35rem;
  font-weight: 700;
  transform: translateZ(8px);
  transition: color 160ms ease, text-shadow 160ms ease;

  ${StyledPaper}:hover & {
    color: #6941c6;
    text-shadow: 0 4px 14px rgba(105, 65, 198, 0.15);
  }
`;