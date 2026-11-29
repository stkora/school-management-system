import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Button, Chip, Container, Grid, Paper, Stack, Typography } from '@mui/material';
import CountUp from 'react-countup';
import styled from 'styled-components';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';

import SeeNotice from '../../components/SeeNotice';
import Students from "../../assets/img1.png";
import Lessons from "../../assets/subjects.svg";
import Tests from "../../assets/assignment.svg";
import Time from "../../assets/time.svg";
import { getClassStudents, getSubjectDetails } from '../../redux/sclassRelated/sclassHandle';
import apiClient from '../../config/apiClient';

const TeacherHomePage = () => {
    const dispatch = useDispatch();
    const { currentUser } = useSelector((state) => state.user);
    const { subjectDetails, sclassStudents } = useSelector((state) => state.sclass);

    const classID = currentUser.teachSclass?._id;
    const subjectID = currentUser.teachSubject?._id;
    const schoolID = currentUser.school?._id;
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const [stats, setStats] = useState({ assignments: 0, exams: 0, periods: 0, todayPeriods: [] });

    useEffect(() => {
        if (subjectID) dispatch(getSubjectDetails(subjectID, "Subject"));
        if (classID) dispatch(getClassStudents(classID));

        Promise.all([
            schoolID && classID ? apiClient.get(`/AssignmentList/${schoolID}`, { params: { sclassName: classID } }).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
            classID ? apiClient.get(`/ExamClass/${classID}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
            currentUser._id ? apiClient.get(`/TimetableTeacher/${currentUser._id}`).catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
        ]).then(([assignRes, examRes, ttRes]) => {
            const periods = Array.isArray(ttRes.data) ? ttRes.data : [];
            setStats({
                assignments: Array.isArray(assignRes.data) ? assignRes.data.length : 0,
                exams: Array.isArray(examRes.data) ? examRes.data.length : 0,
                periods: periods.length,
                todayPeriods: periods.filter((p) => p.dayOfWeek === todayName),
            });
        });
    }, [dispatch, subjectID, classID, schoolID, currentUser._id, todayName]);

    const numberOfStudents = Array.isArray(sclassStudents) ? sclassStudents.length : 0;
    const numberOfSessions = Number(subjectDetails?.sessions || 0);

    return (
        <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
            <PageHeader>
                <div>
                    <p>{currentUser?.school?.schoolName || 'Teaching workspace'}</p>
                    <h1>Welcome, {currentUser?.name || 'Teacher'}</h1>
                </div>
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                    <Button component={Link} to="/Teacher/timetable" variant="outlined" startIcon={<CalendarMonthOutlinedIcon />} size="small">
                        Timetable
                    </Button>
                    <Button component={Link} to="/Teacher/assignments" variant="outlined" startIcon={<AssignmentTurnedInOutlinedIcon />} size="small">
                        Assignments
                    </Button>
                    <Button component={Link} to="/Teacher/exams" variant="contained" startIcon={<AssessmentOutlinedIcon />} size="small">
                        Exams & Gradebook
                    </Button>
                </Stack>
            </PageHeader>

            <Grid container spacing={3}>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Teacher/class">
                        <img src={Students} alt="Students" />
                        <Title>Class Students</Title>
                        <Data start={0} end={numberOfStudents} duration={1.8} />
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Teacher/class">
                        <img src={Lessons} alt="Lessons" />
                        <Title>Subject Sessions</Title>
                        <Data start={0} end={numberOfSessions} duration={1.8} />
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Teacher/assignments">
                        <img src={Tests} alt="Assignments" />
                        <Title>Active Assignments</Title>
                        <Data start={0} end={stats.assignments} duration={1.8} />
                    </StyledPaper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StyledPaper component={Link} to="/Teacher/timetable">
                        <img src={Time} alt="Schedule" />
                        <Title>Weekly Periods</Title>
                        <Data start={0} end={stats.periods} duration={1.8} />
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
                            {stats.exams} exams scheduled
                        </Typography>
                    </StyledPaper>
                </Grid>

                <Grid item xs={12}>
                    <Paper sx={{ p: 2.5 }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                            <Typography variant="h6" fontWeight={700}>
                                Today&apos;s Teaching Schedule ({todayName})
                            </Typography>
                            <Button component={Link} to="/Teacher/timetable" size="small">
                                Full Timetable
                            </Button>
                        </Stack>
                        {stats.todayPeriods.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                                No periods assigned for today.
                            </Typography>
                        ) : (
                            <Stack direction="row" flexWrap="wrap" gap={1.5}>
                                {stats.todayPeriods.map((slot) => (
                                    <Chip
                                        key={slot._id}
                                        color="primary"
                                        variant="outlined"
                                        label={`${slot.startTime}-${slot.endTime} • ${slot.subject?.subName || 'Subject'} (Class ${slot.sclassName?.sclassName || '-'})${slot.room ? ` • ${slot.room}` : ''}`}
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

export default TeacherHomePage;
