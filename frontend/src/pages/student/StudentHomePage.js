import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Button, Chip, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import CountUp from 'react-countup';
import styled from 'styled-components';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';

import { calculateOverallAttendancePercentage } from '../../components/attendanceCalculator';
import CustomPieChart from '../../components/CustomPieChart';
import { getUserDetails } from '../../redux/userRelated/userHandle';
import SeeNotice from '../../components/SeeNotice';
import Subject from "../../assets/subjects.svg";
import Assignment from "../../assets/assignment.svg";
import FeesIcon from "../../assets/img4.png";
import { getSubjectList } from '../../redux/sclassRelated/sclassHandle';
import apiClient from '../../config/apiClient';

const StudentHomePage = () => {
    const dispatch = useDispatch();
    const { userDetails, currentUser, loading, response } = useSelector((state) => state.user);
    const { subjectsList } = useSelector((state) => state.sclass);

    const [subjectAttendance, setSubjectAttendance] = useState([]);
    const [portalStats, setPortalStats] = useState({
        assignmentsTotal: 0,
        assignmentsPending: 0,
        feesPending: 0,
        todayPeriods: [],
        upcomingExams: 0,
    });

    const classID = currentUser.sclassName?._id;
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    useEffect(() => {
        dispatch(getUserDetails(currentUser._id, "Student"));
        if (classID) dispatch(getSubjectList(classID, "ClassSubjects"));

        Promise.all([
            classID ? apiClient.get(`/AssignmentClass/${classID}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
            apiClient.get(`/StudentFees/${currentUser._id}`).catch(() => ({ data: {} })),
            classID ? apiClient.get(`/TimetableClass/${classID}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
            classID ? apiClient.get(`/ExamClass/${classID}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
        ]).then(([assignRes, feeRes, ttRes, examRes]) => {
            const assignList = Array.isArray(assignRes.data) ? assignRes.data : [];
            const ttList = Array.isArray(ttRes.data) ? ttRes.data : [];
            const examList = Array.isArray(examRes.data) ? examRes.data : [];
            const now = new Date(new Date().toDateString());
            setPortalStats({
                assignmentsTotal: assignList.length,
                assignmentsPending: assignList.filter((a) => !a.mySubmission).length,
                feesPending: Number(feeRes.data?.summary?.totalPending || 0),
                todayPeriods: ttList.filter((slot) => slot.dayOfWeek === todayName),
                upcomingExams: examList.filter((exam) => new Date(exam.examDate) >= now).length,
            });
        });
    }, [dispatch, currentUser._id, classID, todayName]);

    useEffect(() => {
        if (userDetails) {
            setSubjectAttendance(userDetails.attendance || []);
        }
    }, [userDetails]);

    const numberOfSubjects = Array.isArray(subjectsList) ? subjectsList.length : 0;
    const overallAttendancePercentage = calculateOverallAttendancePercentage(subjectAttendance);
    const overallAbsentPercentage = 100 - overallAttendancePercentage;

    const chartData = [
        { name: 'Present', value: overallAttendancePercentage },
        { name: 'Absent', value: overallAbsentPercentage }
    ];

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <PageHeader>
                <div>
                    <p>{currentUser?.school?.schoolName || 'Student workspace'} • Class {currentUser?.sclassName?.sclassName || ''}</p>
                    <h1>Welcome back, {currentUser?.name || 'Student'}</h1>
                </div>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                    <Button component={Link} to="/Student/timetable" variant="outlined" startIcon={<CalendarMonthOutlinedIcon />} size="small">
                        Timetable
                    </Button>
                    <Button component={Link} to="/Student/assignments" variant="outlined" startIcon={<AssignmentTurnedInOutlinedIcon />} size="small">
                        Assignments
                    </Button>
                    <Button component={Link} to="/Student/exams" variant="contained" startIcon={<AssessmentOutlinedIcon />} size="small">
                        Report Card
                    </Button>
                </Stack>
            </PageHeader>

            <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Student/subjects">
                        <img src={Subject} alt="Subjects" />
                        <Title>Total Subjects</Title>
                        <Data start={0} end={numberOfSubjects} duration={1.8} />
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                            {portalStats.upcomingExams} upcoming exams
                        </Typography>
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Student/assignments">
                        <img src={Assignment} alt="Assignments" />
                        <Title>Assignments</Title>
                        <Data start={0} end={portalStats.assignmentsTotal} duration={1.8} />
                        <Typography variant="caption" color={portalStats.assignmentsPending > 0 ? 'warning.main' : 'success.main'} sx={{ mt: 0.5 }}>
                            {portalStats.assignmentsPending} pending submission
                        </Typography>
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Student/fees">
                        <img src={FeesIcon} alt="Fees" />
                        <Title>Fee Balance</Title>
                        <Data start={0} end={portalStats.feesPending} duration={1.8} prefix="$" />
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                            {portalStats.feesPending > 0 ? 'Click to view & pay' : 'All dues cleared'}
                        </Typography>
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <ChartContainer>
                        {response ? (
                            <Typography variant="body2" color="text.secondary">No Attendance Found</Typography>
                        ) : loading ? (
                            <Typography variant="body2" color="text.secondary">Loading...</Typography>
                        ) : subjectAttendance && Array.isArray(subjectAttendance) && subjectAttendance.length > 0 ? (
                            <CustomPieChart data={chartData} />
                        ) : (
                            <Typography variant="body2" color="text.secondary">No Attendance Found</Typography>
                        )}
                    </ChartContainer>
                </Grid>

                <Grid item xs={12}>
                    <Paper sx={{ p: 2.5 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                            <Typography variant="h6" fontWeight={700}>
                                Today&apos;s Classes ({todayName})
                            </Typography>
                            <Stack direction="row" spacing={1}>
                                <Button component={Link} to="/Student/fees" size="small" startIcon={<PaymentsOutlinedIcon />}>
                                    Fees
                                </Button>
                                <Button component={Link} to="/Student/timetable" size="small">
                                    Full Timetable
                                </Button>
                            </Stack>
                        </Stack>
                        {portalStats.todayPeriods.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                                No classes scheduled for today.
                            </Typography>
                        ) : (
                            <Stack direction="row" flexWrap="wrap" gap={1.5}>
                                {portalStats.todayPeriods.map((slot) => (
                                    <Chip
                                        key={slot._id}
                                        color="primary"
                                        variant="outlined"
                                        label={`${slot.startTime}-${slot.endTime} • ${slot.subject?.subName || 'Subject'}${slot.teacher?.name ? ` (${slot.teacher.name})` : ''}${slot.room ? ` • ${slot.room}` : ''}`}
                                    />
                                ))}
                            </Stack>
                        )}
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

const ChartContainer = styled.div`
  width: 100%;
  padding: 14px;
  display: flex;
  flex-direction: column;
  height: 190px;
  justify-content: center;
  align-items: center;
  text-align: center;
  border: 1px solid rgba(23, 32, 51, 0.07);
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 10px 30px rgba(23, 32, 51, 0.06);
`;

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

export default StudentHomePage;
