import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { sendPasswordResetEmail } from 'firebase/auth';
import { Button, Grid, Box, Typography, Paper, Checkbox, FormControlLabel, TextField, CssBaseline, IconButton, InputAdornment, CircularProgress } from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import bgpic from "../assets/designlogin.jpg"
import { LightPurpleButton } from '../components/buttonStyles';
import styled from 'styled-components';
import { loginUser } from '../redux/userRelated/userHandle';
import { auth } from '../config/firebase';
import Popup from '../components/Popup';
import AnimatedSchoolScene from '../components/AnimatedSchoolScene';

const defaultTheme = createTheme();

const LoginPage = ({ role }) => {

    const dispatch = useDispatch()
    const navigate = useNavigate()

    const { status, currentUser, response, error, currentRole } = useSelector(state => state.user);;

    const [toggle, setToggle] = useState(false)
    const [loader, setLoader] = useState(false)
    const [showPopup, setShowPopup] = useState(false);
    const [message, setMessage] = useState("");

    const [emailError, setEmailError] = useState(false);
    const [passwordError, setPasswordError] = useState(false);
    const handleSubmit = (event) => {
        event.preventDefault();
        const email = event.target.email.value.trim();
        const password = event.target.password.value;

        if (!email || !password) {
            if (!email) setEmailError(true);
            if (!password) setPasswordError(true);
            return;
        }
        setLoader(true);
        dispatch(loginUser({ email, password }, role));
    };

    const handleInputChange = (event) => {
        const { name } = event.target;
        if (name === 'email') setEmailError(false);
        if (name === 'password') setPasswordError(false);
    };

    const handlePasswordReset = async () => {
        const email = document.getElementById('email').value.trim();
        if (!email) {
            setMessage('Enter your email address first.');
            setShowPopup(true);
            return;
        }
        try {
            await sendPasswordResetEmail(auth, email);
            setMessage('Password reset email sent.');
        } catch (resetError) {
            setMessage(resetError.message || 'Unable to send a password reset email.');
        }
        setShowPopup(true);
    };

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
        else if (status === 'failed') {
            setMessage(response)
            setShowPopup(true)
            setLoader(false)
        }
        else if (status === 'error') {
            setMessage("Network Error")
            setShowPopup(true)
            setLoader(false)
        }
    }, [status, currentRole, navigate, error, response, currentUser]);

    return (
        <ThemeProvider theme={defaultTheme}>
            <Grid
                container
                component="main"
                sx={{
                    position: 'relative',
                    isolation: 'isolate',
                    minHeight: '100vh',
                    background: 'linear-gradient(135deg, #f8fafc, #eef2ff)',
                }}
            >
                <AnimatedSchoolScene />
                <CssBaseline />
                <Grid
                    item
                    xs={12}
                    sm={7}
                    md={6}
                    component={Paper}
                    elevation={6}
                    square={false}
                    sx={{
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: { xs: 0, sm: '0 24px 24px 0' },
                        position: 'relative',
                        zIndex: 1,
                        backgroundColor: 'rgba(255, 255, 255, 0.9)',
                        backdropFilter: 'blur(10px)',
                        px: { xs: 2, sm: 3, md: 4 },
                        py: { xs: 4, sm: 5 },
                        boxShadow: { xs: 'none', sm: '18px 0 50px rgba(34, 24, 58, 0.12)' },
                    }}
                >
                    <Box
                        sx={{
                            width: '100%',
                            maxWidth: 460,
                            mx: 'auto',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                        }}
                    >
                        <Typography variant="h4" sx={{ mb: 1.5, color: "#2c2143", fontWeight: 750, letterSpacing: '-0.04em' }}>
                            {role} Login
                        </Typography>
                        <Typography variant="body2" color="text.secondary" textAlign="center">
                            {role === "Admin"
                                ? "Manage your school, classes, students, and teachers."
                                : role === "Teacher"
                                    ? "Access your classes, record attendance, and review student progress."
                                    : "View your subjects, attendance, and academic progress."}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 1 }}>
                            {role === "Student" || role === "Teacher"
                                ? "Sign in with the email address and password linked to your school account."
                                : "Welcome back. Enter your account details to continue."}
                        </Typography>
                        <Box component="form" noValidate onSubmit={handleSubmit} sx={{ mt: 2, width: '100%' }}>
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                id="email"
                                label="Enter your email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                error={emailError}
                                helperText={emailError && 'Email is required'}
                                onChange={handleInputChange}
                            />
                            <TextField
                                margin="normal"
                                required
                                fullWidth
                                name="password"
                                label="Password"
                                type={toggle ? 'text' : 'password'}
                                id="password"
                                autoComplete="current-password"
                                error={passwordError}
                                helperText={passwordError && 'Password is required'}
                                onChange={handleInputChange}
                                InputProps={{
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton
                                                aria-label={toggle ? 'Hide password' : 'Show password'}
                                                onClick={() => setToggle(!toggle)}
                                                edge="end"
                                            >
                                                {toggle ? (
                                                    <Visibility />
                                                ) : (
                                                    <VisibilityOff />
                                                )}
                                            </IconButton>
                                        </InputAdornment>
                                    ),
                                }}
                            />
                            <Grid container sx={{ display: "flex", justifyContent: "space-between" }}>
                                <FormControlLabel
                                    control={<Checkbox value="remember" color="primary" />}
                                    label="Remember me"
                                />
                            </Grid>
                            <LightPurpleButton
                                type="submit"
                                fullWidth
                                variant="contained"
                                disabled={loader}
                                sx={{ mt: 3, minHeight: 48 }}
                            >
                                {loader ?
                                    <CircularProgress size={24} color="inherit" />
                                    : "Login"}
                            </LightPurpleButton>
                            <Button fullWidth onClick={handlePasswordReset} disabled={loader} sx={{ mt: 1 }}>
                                Forgot password?
                            </Button>
                            {role === "Admin" ? (
                                <Grid container justifyContent="center" sx={{ mb: 2 }}>
                                    <Typography variant="body2">
                                        Don't have an account?{' '}
                                        <StyledLink to="/Adminregister">Sign up</StyledLink>
                                    </Typography>
                                </Grid>
                            ) : (
                                <Grid container justifyContent="center" sx={{ mb: 2 }}>
                                    <Typography variant="body2">
                                        Need an account?{' '}
                                        <StyledLink to="/register">Register here</StyledLink>
                                    </Typography>
                                </Grid>
                            )}
                            <Grid container justifyContent="center">
                                <StyledLink to="/choose">Switch role</StyledLink>
                            </Grid>
                        </Box>
                    </Box>
                </Grid>
                <Grid
                    item
                    xs={false}
                    sm={5}
                    md={6}
                    sx={{
                        display: { xs: 'none', sm: 'block' },
                        minHeight: '100vh',
                        backgroundImage: `linear-gradient(135deg, rgba(42, 27, 73, 0.2), rgba(54, 44, 106, 0.05)), url(${bgpic})`,
                        backgroundRepeat: 'no-repeat',
                        backgroundColor: (t) =>
                            t.palette.mode === 'light' ? t.palette.grey[50] : t.palette.grey[900],
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        borderRadius: '24px 0 0 24px',
                        overflow: 'hidden',
                    }}
                />
            </Grid>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </ThemeProvider>
    );
}

export default LoginPage

const StyledLink = styled(Link)`
  margin-top: 9px;
  text-decoration: none;
  color: #7f56da;
`;
