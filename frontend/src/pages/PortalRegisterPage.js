import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
    Box,
    Button,
    CircularProgress,
    Container,
    CssBaseline,
    MenuItem,
    Paper,
    TextField,
    Typography,
} from '@mui/material';
import apiClient from '../config/apiClient';
import styled from 'styled-components';
import { registerUser } from '../redux/userRelated/userHandle';
import { underControl } from '../redux/userRelated/userSlice';
import Popup from '../components/Popup';
import AnimatedSchoolScene from '../components/AnimatedSchoolScene';

const PortalRegisterPage = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { status, response, currentRole } = useSelector((state) => state.user);
    const [role, setRole] = useState('Student');
    const [schools, setSchools] = useState([]);
    const [classes, setClasses] = useState([]);
    const [school, setSchool] = useState('');
    const [classId, setClassId] = useState('');
    const [loadingSchools, setLoadingSchools] = useState(true);
    const [loadingClasses, setLoadingClasses] = useState(false);
    const [loader, setLoader] = useState(false);
    const [message, setMessage] = useState('');
    const [showPopup, setShowPopup] = useState(false);

    useEffect(() => {
        dispatch(underControl());
        let active = true;

        apiClient.get('/Schools')
            .then(({ data }) => {
                if (active) setSchools(data);
            })
            .catch(() => {
                if (active) {
                    setMessage('Could not load schools. Please try again later.');
                    setShowPopup(true);
                }
            })
            .finally(() => {
                if (active) setLoadingSchools(false);
            });

        return () => {
            active = false;
        };
    }, [dispatch]);

    useEffect(() => {
        if (!school) {
            setClasses([]);
            setClassId('');
            setLoadingClasses(false);
            return undefined;
        }

        let active = true;
        setLoadingClasses(true);
        setClasses([]);
        setClassId('');

        apiClient.get(`/SclassList/${school}`)
            .then(({ data }) => {
                if (active) setClasses(Array.isArray(data) ? data : []);
            })
            .catch(() => {
                if (active) {
                    setMessage('Could not load classes for this school. Please try again.');
                    setShowPopup(true);
                }
            })
            .finally(() => {
                if (active) setLoadingClasses(false);
            });

        return () => {
            active = false;
        };
    }, [school]);

    useEffect(() => {
        if (status === 'success' && currentRole === role) {
            navigate(`/${role}/dashboard`);
        } else if (status === 'failed') {
            setMessage(response || 'Registration failed. Please check your details.');
            setShowPopup(true);
            setLoader(false);
        } else if (status === 'error') {
            setMessage('Could not reach the server. Please try again.');
            setShowPopup(true);
            setLoader(false);
        }
    }, [currentRole, navigate, response, role, status]);

    const handleSubmit = (event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const name = formData.get('name').trim();
        const password = formData.get('password');
        const selectedSchool = schools.find((item) => item._id === school);

        const fields = role === 'Student'
            ? {
                name,
                email: formData.get('email').trim(),
                password,
                legacyPassword: formData.get('legacyPassword'),
                rollNum: formData.get('rollNum'),
                sclassName: classId,
                adminID: school,
            }
            : {
                name,
                password,
                email: formData.get('email').trim(),
                school,
                teachSclass: classId,
            };

        if (!selectedSchool || !classId) {
            setMessage('Select a school and class to continue.');
            setShowPopup(true);
            return;
        }

        setLoader(true);
        dispatch(registerUser(fields, role));
    };

    return (
        <Page>
            <AnimatedSchoolScene />
            <CssBaseline />
            <Paper
                elevation={8}
                sx={{
                    width: '100%',
                    maxWidth: 520,
                    p: { xs: 3, sm: 5 },
                    border: '1px solid rgba(85, 67, 133, 0.1)',
                    borderRadius: { xs: 3, sm: 4 },
                    boxShadow: '0 24px 70px rgba(34, 24, 58, 0.18)',
                    position: 'relative',
                    zIndex: 1,
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    backdropFilter: 'blur(10px)',
                }}
            >
                <Typography component="h1" variant="h4" fontWeight={700} color="#2c2143" textAlign="center">
                    Create an account
                </Typography>
                <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 1, mb: 3 }}>
                    Register with your school to access the portal.
                </Typography>

                <Box component="form" onSubmit={handleSubmit} sx={{ display: 'grid', gap: 2 }}>
                    <TextField
                        select
                        label="Account type"
                        value={role}
                        onChange={(event) => setRole(event.target.value)}
                        fullWidth
                    >
                        <MenuItem value="Student">Student</MenuItem>
                        <MenuItem value="Teacher">Teacher</MenuItem>
                    </TextField>

                    <TextField name="name" label="Full name" autoComplete="name" required fullWidth />

                    {role === 'Student' ? (
                        <>
                            <TextField name="email" label="Email" type="email" autoComplete="email" required fullWidth />
                            <TextField
                                name="rollNum"
                                label="Roll number"
                                type="number"
                                inputProps={{ min: 0, step: 1 }}
                                required
                                fullWidth
                            />
                            <TextField
                                name="legacyPassword"
                                label="Previous password (migrated accounts only)"
                                type="password"
                                autoComplete="current-password"
                                fullWidth
                                helperText="Leave blank if you are creating a new student account."
                            />
                        </>
                    ) : (
                        <TextField name="email" label="Email" type="email" autoComplete="email" required fullWidth />
                    )}

                    <TextField
                        select
                        label="School"
                        value={school}
                        onChange={(event) => setSchool(event.target.value)}
                        required
                        fullWidth
                        disabled={loadingSchools || schools.length === 0}
                        helperText={loadingSchools ? 'Loading schools...' : schools.length === 0 ? 'No schools are available yet.' : ''}
                    >
                        {schools.map((item) => (
                            <MenuItem key={item._id} value={item._id}>{item.schoolName}</MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        select
                        label="Class"
                        value={classId}
                        onChange={(event) => setClassId(event.target.value)}
                        required
                        fullWidth
                        disabled={!school || loadingClasses || classes.length === 0}
                        helperText={
                            loadingClasses
                                ? 'Loading classes...'
                                : school && classes.length === 0
                                    ? 'No classes are available for this school.'
                                    : ''
                        }
                    >
                        {classes.map((item) => (
                            <MenuItem key={item._id} value={item._id}>{item.sclassName}</MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        name="password"
                        label="Password"
                        type="password"
                        autoComplete="new-password"
                        required
                        fullWidth
                    />

                    <Button type="submit" variant="contained" disabled={loader || loadingSchools || loadingClasses}>
                        {loader ? <CircularProgress size={24} color="inherit" /> : 'Register'}
                    </Button>
                </Box>

                <Typography variant="body2" textAlign="center" sx={{ mt: 3 }}>
                    Already registered?{' '}
                    <StyledLink to={role === 'Student' ? '/Studentlogin' : '/Teacherlogin'}>Log in</StyledLink>
                </Typography>
                <Typography variant="body2" textAlign="center" sx={{ mt: 1 }}>
                    School administrator? <StyledLink to="/Adminregister">Create a school</StyledLink>
                </Typography>
            </Paper>
            <Popup message={message} setShowPopup={setShowPopup} showPopup={showPopup} />
        </Page>
    );
};

export default PortalRegisterPage;

const Page = styled(Container)`
    position: relative;
    isolation: isolate;
    width: 100%;
    max-width: none;
    min-height: 100vh;
    min-height: 100dvh;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: clamp(1.25rem, 5vw, 3rem) 1rem;
    background:
        radial-gradient(circle at 15% 15%, rgba(162, 132, 229, 0.38), transparent 25rem),
        linear-gradient(135deg, #211735 0%, #30204f 50%, #241b4f 100%);
`;

const StyledLink = styled(Link)`
    color: #7f56da;
    text-decoration: none;

    &:hover {
        text-decoration: underline;
    }
`;
