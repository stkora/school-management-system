import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Box, Button, Chip, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import CountUp from 'react-countup';
import styled from 'styled-components';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';

import SeeNotice from '../../components/SeeNotice';
import Students from "../../assets/img1.png";
import Classes from "../../assets/img2.png";
import Teachers from "../../assets/img3.png";
import Fees from "../../assets/img4.png";
import { getAllSclasses } from '../../redux/sclassRelated/sclassHandle';
import { getAllStudents } from '../../redux/studentRelated/studentHandle';
import { getAllTeachers } from '../../redux/teacherRelated/teacherHandle';
import apiClient from '../../config/apiClient';

const AdminHomePage = () => {
    const dispatch = useDispatch();
    const { studentsList } = useSelector((state) => state.student);
    const { sclassesList } = useSelector((state) => state.sclass);
    const { teachersList } = useSelector((state) => state.teacher);
    const { currentUser } = useSelector((state) => state.user);

    const adminID = currentUser._id;

    const [ops, setOps] = useState({
        totalCollected: 0,
        totalPending: 0,
        overdueCount: 0,
        assignmentsCount: 0,
        examsCount: 0,
        timetableCount: 0,
    });

    useEffect(() => {
        dispatch(getAllStudents(adminID));
        dispatch(getAllSclasses(adminID, "Sclass"));
        dispatch(getAllTeachers(adminID));

        Promise.all([
            apiClient.get(`/FeeList/${adminID}`).catch(() => ({ data: {} })),
            apiClient.get(`/AssignmentList/${adminID}`).catch(() => ({ data: [] })),
            apiClient.get(`/ExamList/${adminID}`).catch(() => ({ data: [] })),
            apiClient.get(`/TimetableList/${adminID}`).catch(() => ({ data: [] })),
        ]).then(([feeRes, assignRes, examRes, ttRes]) => {
            const feeSummary = feeRes.data?.summary || {};
            setOps({
                totalCollected: Number(feeSummary.totalCollected || 0),
                totalPending: Number(feeSummary.totalPending || 0),
                overdueCount: Number(feeSummary.overdueCount || 0),
                assignmentsCount: Array.isArray(assignRes.data) ? assignRes.data.length : 0,
                examsCount: Array.isArray(examRes.data) ? examRes.data.length : 0,
                timetableCount: Array.isArray(ttRes.data) ? ttRes.data.length : 0,
            });
        });
    }, [adminID, dispatch]);

    const numberOfStudents = Array.isArray(studentsList) ? studentsList.length : 0;
    const numberOfClasses = Array.isArray(sclassesList) ? sclassesList.length : 0;
    const numberOfTeachers = Array.isArray(teachersList) ? teachersList.length : 0;

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <PageHeader>
                <div>
                    <p>{currentUser?.schoolName || 'School overview'}</p>
                    <h1>Good to see you, {currentUser?.name || 'Admin'}</h1>
                </div>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                    <Button component={Link} to="/Admin/timetable" variant="outlined" startIcon={<CalendarMonthOutlinedIcon />} size="small">
                        Timetable
                    </Button>
                    <Button component={Link} to="/Admin/fees" variant="outlined" startIcon={<PaymentsOutlinedIcon />} size="small">
                        Fees
                    </Button>
                    <Button component={Link} to="/Admin/exams" variant="contained" startIcon={<AssessmentOutlinedIcon />} size="small">
                        Exams & Grades
                    </Button>
                </Stack>
            </PageHeader>

            <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Admin/students">
                        <img src={Students} alt="Students" />
                        <Title>Total Students</Title>
                        <Data start={0} end={numberOfStudents} duration={1.8} />
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Admin/classes">
                        <img src={Classes} alt="Classes" />
                        <Title>Total Classes</Title>
                        <Data start={0} end={numberOfClasses} duration={1.8} />
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Admin/teachers">
                        <img src={Teachers} alt="Teachers" />
                        <Title>Total Teachers</Title>
                        <Data start={0} end={numberOfTeachers} duration={1.8} />
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Admin/fees">
                        <img src={Fees} alt="Fees" />
                        <Title>Fees Collected</Title>
                        <Data start={0} end={ops.totalCollected} duration={1.8} prefix="$" />
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                            ${ops.totalPending.toLocaleString()} pending
                        </Typography>
                    </StyledPaper>
                </Grid>

                <Grid item xs={12}>
                    <Paper sx={{ p: 2.5 }}>
                        <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" spacing={2}>
                            <Box>
                                <Typography variant="subtitle1" fontWeight={700}>
                                    Academic Operations Snapshot
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Live counts across schedules, coursework, examinations, and billing.
                                </Typography>
                            </Box>
                            <Stack direction="row" flexWrap="wrap" gap={1}>
                                <Chip
                                    component={Link}
                                    to="/Admin/timetable"
                                    clickable
                                    icon={<CalendarMonthOutlinedIcon />}
                                    label={`${ops.timetableCount} Timetable Periods`}
                                    color="primary"
                                    variant="outlined"
                                />
                                <Chip
                                    component={Link}
                                    to="/Admin/assignments"
                                    clickable
                                    icon={<AssignmentTurnedInOutlinedIcon />}
                                    label={`${ops.assignmentsCount} Assignments`}
                                    color="secondary"
                                    variant="outlined"
                                />
                                <Chip
                                    component={Link}
                                    to="/Admin/exams"
                                    clickable
                                    icon={<AssessmentOutlinedIcon />}
                                    label={`${ops.examsCount} Scheduled Exams`}
                                    color="success"
                                    variant="outlined"
                                />
                                <Chip
                                    component={Link}
                                    to="/Admin/fees"
                                    clickable
                                    icon={<AddCircleOutlineIcon />}
                                    label={`${ops.overdueCount} Overdue Invoices`}
                                    color={ops.overdueCount > 0 ? 'error' : 'default'}
                                    variant="outlined"
                                />
                            </Stack>
                        </Stack>
                    </Paper>
                </Grid>

                <Grid item xs={12}>
                    <NoticeCard>
                        <SeeNotice />
                    </NoticeCard>
                </Grid>
            </Grid>
        </Container>
    );
};

const StyledPaper = styled(Paper)`
  padding: 20px;
  display: flex;
  flex-direction: column;
  height: 190px;
  justify-content: center;
  align-items: flex-start;
  border: 1px solid rgba(23, 32, 51, 0.07);
  border-radius: 18px;
  background: linear-gradient(145deg, #ffffff 0%, #fafbff 100%);
  box-shadow: 0 10px 30px rgba(23, 32, 51, 0.06);
  transition: transform 180ms ease, box-shadow 180ms ease;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 16px 36px rgba(23, 32, 51, 0.1);
  }

  img {
    width: 42px;
    height: 42px;
    margin-bottom: 14px;
  }
`;

const Title = styled.p`
  margin: 0 0 4px;
  color: #697386;
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
`;

const Data = styled(CountUp)`
  color: #172033;
  font-size: clamp(1.8rem, 3vw, 2.35rem);
  font-weight: 800;
  letter-spacing: -0.04em;
`;

const PageHeader = styled.header`
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;

  p {
    margin: 0 0 4px;
    color: #4f46e5;
    font-size: 0.78rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    color: #172033;
    font-size: clamp(1.7rem, 4vw, 2.35rem);
    letter-spacing: -0.04em;
  }
`;

const NoticeCard = styled(Paper)`
  display: flex;
  flex-direction: column;
  padding: 20px;
  border: 1px solid rgba(23, 32, 51, 0.07);
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 10px 30px rgba(23, 32, 51, 0.06);
`;

export default AdminHomePage;
