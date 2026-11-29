import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    FormControl,
    Grid,
    IconButton,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    Stack,
    Tab,
    Table,
    TableBody,
    TableContainer,
    TableHead,
    Tabs,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import apiClient from '../../config/apiClient';
import Popup from '../../components/Popup';
import CustomBarChart from '../../components/CustomBarChart';
import { StyledTableCell, StyledTableRow } from '../../components/styles';

const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

const ExamsAndReportCardPage = ({ role }) => {
    const { currentUser } = useSelector((state) => state.user);
    const schoolId = role === 'Admin' ? currentUser?._id : currentUser?.school?._id;

    const [activeTab, setActiveTab] = useState('schedule');
    const [exams, setExams] = useState([]);
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    const [classFilter, setClassFilter] = useState('ALL');
    const [selectedStudentId, setSelectedStudentId] = useState(role === 'Student' ? currentUser?._id : '');
    const [reportCard, setReportCard] = useState(null);
    const [reportLoading, setReportLoading] = useState(false);

    // Exam create/edit dialog
    const [examDialogOpen, setExamDialogOpen] = useState(false);
    const [editingExamId, setEditingExamId] = useState(null);
    const [examForm, setExamForm] = useState({
        examName: '',
        sclassName: '',
        subject: '',
        examDate: '',
        startTime: '09:00',
        endTime: '11:00',
        room: '',
        maxMarks: 100,
        passingMarks: 35,
        instructions: '',
    });

    // Quick inline grade update dialog (for Admin & Teacher)
    const [gradeDialog, setGradeDialog] = useState({ open: false, subId: '', subName: '', marksObtained: '', maxMarks: 100 });

    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');
    const [popup, setPopup] = useState({ show: false, message: '' });

    const loadScheduleData = useCallback(async () => {
        if (!currentUser) return;
        setLoading(true);
        try {
            if (role === 'Admin') {
                const [examRes, classRes, subjectRes, studentRes] = await Promise.all([
                    apiClient.get(`/ExamList/${schoolId}`),
                    apiClient.get(`/SclassList/${schoolId}`),
                    apiClient.get(`/AllSubjects/${schoolId}`),
                    apiClient.get(`/Students/${schoolId}`),
                ]);
                setExams(Array.isArray(examRes.data) ? examRes.data : []);
                setClasses(Array.isArray(classRes.data) ? classRes.data : []);
                setSubjects(Array.isArray(subjectRes.data) ? subjectRes.data : []);
                const studentList = Array.isArray(studentRes.data) ? studentRes.data : [];
                setStudents(studentList);
                if (!selectedStudentId && studentList.length) {
                    setSelectedStudentId(studentList[0]._id);
                }
            } else if (role === 'Teacher') {
                const classId = currentUser.teachSclass?._id;
                const [examRes, subjectRes, studentRes] = await Promise.all([
                    classId ? apiClient.get(`/ExamClass/${classId}`) : Promise.resolve({ data: [] }),
                    classId ? apiClient.get(`/ClassSubjects/${classId}`) : Promise.resolve({ data: [] }),
                    classId ? apiClient.get(`/Sclass/Students/${classId}`) : Promise.resolve({ data: [] }),
                ]);
                setExams(Array.isArray(examRes.data) ? examRes.data : []);
                setSubjects(Array.isArray(subjectRes.data) ? subjectRes.data : []);
                const studentList = Array.isArray(studentRes.data) ? studentRes.data : [];
                setStudents(studentList);
                if (currentUser.teachSclass) setClasses([currentUser.teachSclass]);
                if (!selectedStudentId && studentList.length) {
                    setSelectedStudentId(studentList[0]._id);
                }
            } else if (role === 'Student' && currentUser.sclassName?._id) {
                const examRes = await apiClient.get(`/ExamClass/${currentUser.sclassName._id}`);
                setExams(Array.isArray(examRes.data) ? examRes.data : []);
                setSelectedStudentId(currentUser._id);
            }
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to load exam data' });
        } finally {
            setLoading(false);
        }
    }, [currentUser, role, schoolId, selectedStudentId]);

    useEffect(() => {
        loadScheduleData();
    }, [loadScheduleData]);

    const loadReportCard = useCallback(async (studentId) => {
        if (!studentId) {
            setReportCard(null);
            return;
        }
        setReportLoading(true);
        try {
            const { data } = await apiClient.get(`/ReportCard/${studentId}`);
            setReportCard(data);
        } catch (err) {
            setReportCard(null);
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to load report card' });
        } finally {
            setReportLoading(false);
        }
    }, []);

    useEffect(() => {
        if (activeTab === 'report' && selectedStudentId) {
            loadReportCard(selectedStudentId);
        }
    }, [activeTab, selectedStudentId, loadReportCard]);

    const filteredExams = useMemo(() => {
        if (role !== 'Admin' || classFilter === 'ALL') return exams;
        return exams.filter((exam) => (exam.sclassName?._id || exam.sclassName) === classFilter);
    }, [exams, role, classFilter]);

    const filteredStudents = useMemo(() => {
        if (role !== 'Admin' || classFilter === 'ALL') return students;
        return students.filter((st) => (st.sclassName?._id || st.sclassName) === classFilter);
    }, [students, role, classFilter]);

    const classSubjects = useMemo(() => {
        if (!examForm.sclassName) return [];
        return subjects.filter((s) => (s.sclassName?._id || s.sclassName) === examForm.sclassName);
    }, [subjects, examForm.sclassName]);

    const openCreateExam = () => {
        const defaultClass = role === 'Teacher'
            ? (currentUser.teachSclass?._id || '')
            : (classFilter !== 'ALL' ? classFilter : (classes[0]?._id || ''));
        setEditingExamId(null);
        setExamForm({
            examName: 'Mid-Term Examination',
            sclassName: defaultClass,
            subject: role === 'Teacher' ? (currentUser.teachSubject?._id || '') : '',
            examDate: new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10),
            startTime: '09:00',
            endTime: '11:00',
            room: '',
            maxMarks: 100,
            passingMarks: 35,
            instructions: '',
        });
        setFormError('');
        setExamDialogOpen(true);
    };

    const openEditExam = (exam) => {
        setEditingExamId(exam._id);
        setExamForm({
            examName: exam.examName || '',
            sclassName: exam.sclassName?._id || exam.sclassName || '',
            subject: exam.subject?._id || exam.subject || '',
            examDate: exam.examDate ? new Date(exam.examDate).toISOString().substring(0, 10) : '',
            startTime: exam.startTime || '09:00',
            endTime: exam.endTime || '11:00',
            room: exam.room || '',
            maxMarks: exam.maxMarks || 100,
            passingMarks: exam.passingMarks ?? 35,
            instructions: exam.instructions || '',
        });
        setFormError('');
        setExamDialogOpen(true);
    };

    const handleSaveExam = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            if (editingExamId) {
                await apiClient.put(`/Exam/${editingExamId}`, examForm);
                setPopup({ show: true, message: 'Exam schedule updated.' });
            } else {
                await apiClient.post('/ExamCreate', examForm);
                setPopup({ show: true, message: 'Exam scheduled successfully.' });
            }
            setExamDialogOpen(false);
            await loadScheduleData();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to save exam schedule');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteExam = async (id) => {
        if (!window.confirm('Delete this scheduled exam?')) return;
        try {
            await apiClient.delete(`/Exam/${id}`);
            setPopup({ show: true, message: 'Exam schedule removed.' });
            await loadScheduleData();
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to delete exam' });
        }
    };

    const handleSaveStudentMarks = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await apiClient.put(`/UpdateExamResult/${selectedStudentId}`, {
                subName: gradeDialog.subId,
                marksObtained: Number(gradeDialog.marksObtained),
            });
            setGradeDialog({ open: false, subId: '', subName: '', marksObtained: '', maxMarks: 100 });
            setPopup({ show: true, message: 'Marks updated on report card.' });
            await loadReportCard(selectedStudentId);
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to update marks' });
        } finally {
            setSaving(false);
        }
    };

    const exportReportCardCsv = () => {
        if (!reportCard) return;
        const headers = ['Subject', 'Code', 'Assessment', 'Marks Obtained', 'Max Marks', 'Percentage', 'Grade', 'Remark'];
        const rows = reportCard.subjects.map((row) => [
            row.subName,
            row.subCode,
            row.examName,
            row.marksObtained ?? 'Not Graded',
            row.maxMarks,
            row.percentage !== null ? `${row.percentage}%` : '-',
            row.grade,
            row.remark,
        ]);
        rows.push([]);
        rows.push(['Overall Total', '', '', reportCard.summary.totalObtained, reportCard.summary.totalMax, `${reportCard.summary.overallPercentage}%`, reportCard.summary.overallGrade, reportCard.summary.remark]);
        const csvContent = [headers, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `report-card-${reportCard.student.name.replace(/\s+/g, '-').toLowerCase()}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const chartData = useMemo(() => {
        if (!reportCard?.subjects) return [];
        return reportCard.subjects
            .filter((s) => s.marksObtained !== null)
            .map((s) => ({
                subName: { subName: s.subName },
                marksObtained: s.marksObtained,
            }));
    }, [reportCard]);

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Paper sx={{ p: { xs: 2.5, md: 3 }, mb: 3 }} className="no-print">
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography variant="overline" color="primary" fontWeight={700}>
                            Assessments & Academic Transcripts
                        </Typography>
                        <Typography variant="h4">Exams & Report Cards</Typography>
                        <Typography variant="body2" color="text.secondary">
                            Manage upcoming exam timetables, gradebooks, GPA summaries, and printable report cards.
                        </Typography>
                    </Box>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                        {role === 'Admin' && (
                            <FormControl size="small" sx={{ minWidth: 180 }}>
                                <InputLabel>Class</InputLabel>
                                <Select value={classFilter} label="Class" onChange={(e) => setClassFilter(e.target.value)}>
                                    <MenuItem value="ALL">All Classes</MenuItem>
                                    {classes.map((cls) => (
                                        <MenuItem key={cls._id} value={cls._id}>Class {cls.sclassName}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        )}
                        {(role === 'Admin' || role === 'Teacher') && activeTab === 'schedule' && (
                            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateExam}>
                                Schedule Exam
                            </Button>
                        )}
                    </Stack>
                </Stack>

                <Tabs value={activeTab} onChange={(_, val) => setActiveTab(val)} sx={{ mt: 2, borderTop: '1px solid rgba(23,32,51,0.08)' }}>
                    <Tab icon={<EventNoteOutlinedIcon />} iconPosition="start" value="schedule" label="Exam Schedule" />
                    <Tab icon={<AssessmentOutlinedIcon />} iconPosition="start" value="report" label="Report Card & Gradebook" />
                </Tabs>
            </Paper>

            {activeTab === 'schedule' ? (
                loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                        <CircularProgress />
                    </Box>
                ) : filteredExams.length === 0 ? (
                    <Paper sx={{ p: 5, textAlign: 'center' }}>
                        <EventNoteOutlinedIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                        <Typography variant="h6">No Exams Scheduled</Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            {role === 'Student' ? 'No exam dates have been published for your class yet.' : 'Schedule an exam to notify students and set subject max marks.'}
                        </Typography>
                        {(role === 'Admin' || role === 'Teacher') && (
                            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreateExam}>
                                Schedule Exam
                            </Button>
                        )}
                    </Paper>
                ) : (
                    <Paper sx={{ p: 2.5 }}>
                        <TableContainer sx={{ overflowX: 'auto' }}>
                            <Table>
                                <TableHead>
                                    <StyledTableRow>
                                        <StyledTableCell>Exam</StyledTableCell>
                                        <StyledTableCell>Subject</StyledTableCell>
                                        <StyledTableCell>Class</StyledTableCell>
                                        <StyledTableCell>Date</StyledTableCell>
                                        <StyledTableCell>Time</StyledTableCell>
                                        <StyledTableCell>Room</StyledTableCell>
                                        <StyledTableCell align="right">Max / Pass</StyledTableCell>
                                        {(role === 'Admin' || role === 'Teacher') && (
                                            <StyledTableCell align="center">Actions</StyledTableCell>
                                        )}
                                    </StyledTableRow>
                                </TableHead>
                                <TableBody>
                                    {filteredExams.map((exam) => {
                                        const examDate = new Date(exam.examDate);
                                        const upcoming = examDate >= new Date(new Date().toDateString());
                                        return (
                                            <StyledTableRow key={exam._id}>
                                                <StyledTableCell>
                                                    <Typography variant="subtitle2" fontWeight={700}>{exam.examName}</Typography>
                                                    {exam.instructions && (
                                                        <Typography variant="caption" color="text.secondary">{exam.instructions}</Typography>
                                                    )}
                                                </StyledTableCell>
                                                <StyledTableCell>
                                                    {exam.subject?.subName} {exam.subject?.subCode ? `(${exam.subject.subCode})` : ''}
                                                </StyledTableCell>
                                                <StyledTableCell>Class {exam.sclassName?.sclassName || '-'}</StyledTableCell>
                                                <StyledTableCell>
                                                    <Stack direction="row" spacing={1} alignItems="center">
                                                        <span>{examDate.toISOString().substring(0, 10)}</span>
                                                        <Chip size="small" label={upcoming ? 'Upcoming' : 'Completed'} color={upcoming ? 'primary' : 'default'} variant="outlined" />
                                                    </Stack>
                                                </StyledTableCell>
                                                <StyledTableCell>{exam.startTime} - {exam.endTime}</StyledTableCell>
                                                <StyledTableCell>{exam.room || 'TBA'}</StyledTableCell>
                                                <StyledTableCell align="right">{exam.maxMarks} / {exam.passingMarks}</StyledTableCell>
                                                {(role === 'Admin' || role === 'Teacher') && (
                                                    <StyledTableCell align="center">
                                                        <Tooltip title="Edit Exam">
                                                            <IconButton size="small" onClick={() => openEditExam(exam)}>
                                                                <EditOutlinedIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                        <Tooltip title="Delete Exam">
                                                            <IconButton size="small" color="error" onClick={() => handleDeleteExam(exam._id)}>
                                                                <DeleteOutlineIcon fontSize="small" />
                                                            </IconButton>
                                                        </Tooltip>
                                                    </StyledTableCell>
                                                )}
                                            </StyledTableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Paper>
                )
            ) : (
                <Stack spacing={3}>
                    <Paper sx={{ p: 2.5 }} className="no-print">
                        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={2}>
                            {(role === 'Admin' || role === 'Teacher') ? (
                                <FormControl size="small" sx={{ minWidth: 280 }}>
                                    <InputLabel>Select Student</InputLabel>
                                    <Select
                                        value={selectedStudentId}
                                        label="Select Student"
                                        onChange={(e) => setSelectedStudentId(e.target.value)}
                                    >
                                        {filteredStudents.map((st) => (
                                            <MenuItem key={st._id} value={st._id}>
                                                {st.name} (Roll #{st.rollNum} • Class {st.sclassName?.sclassName || currentUser?.teachSclass?.sclassName || '-'})
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            ) : (
                                <Typography variant="subtitle1" fontWeight={700}>
                                    Official Academic Report Card
                                </Typography>
                            )}

                            <Stack direction="row" spacing={1.5}>
                                <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={exportReportCardCsv} disabled={!reportCard}>
                                    Export CSV
                                </Button>
                                <Button variant="contained" startIcon={<PrintOutlinedIcon />} onClick={() => window.print()} disabled={!reportCard}>
                                    Print Report Card
                                </Button>
                            </Stack>
                        </Stack>
                    </Paper>

                    {reportLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                            <CircularProgress />
                        </Box>
                    ) : !reportCard ? (
                        <Paper sx={{ p: 5, textAlign: 'center' }}>
                            <Typography color="text.secondary">
                                Select a student to inspect their report card and gradebook.
                            </Typography>
                        </Paper>
                    ) : (
                        <>
                            <Paper sx={{ p: { xs: 2.5, md: 4 } }}>
                                <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2}>
                                    <Box>
                                        <Typography variant="overline" color="primary" fontWeight={700}>
                                            {reportCard.student.school?.schoolName || 'School Academic Transcript'}
                                        </Typography>
                                        <Typography variant="h4">{reportCard.student.name}</Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            Roll Number: <strong>{reportCard.student.rollNum}</strong> • Class: <strong>{reportCard.student.sclassName?.sclassName || '-'}</strong>
                                        </Typography>
                                    </Box>
                                    <Stack direction="row" spacing={1} flexWrap="wrap" gap={1}>
                                        <Chip
                                            label={reportCard.summary.gradedCount === 0 ? 'Pending Grades' : reportCard.summary.passedAll ? 'Promoted / Passed' : 'Needs Review'}
                                            color={reportCard.summary.gradedCount === 0 ? 'default' : reportCard.summary.passedAll ? 'success' : 'error'}
                                        />
                                        {reportCard.summary.classRank && (
                                            <Chip label={`Class Rank #${reportCard.summary.classRank} / ${reportCard.summary.classSize}`} color="primary" variant="outlined" />
                                        )}
                                    </Stack>
                                </Stack>

                                <Divider sx={{ my: 3 }} />

                                <Grid container spacing={2} sx={{ mb: 3 }}>
                                    <Grid item xs={6} md={3}>
                                        <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc' }}>
                                            <Typography variant="caption" color="text.secondary" fontWeight={700}>OVERALL SCORE</Typography>
                                            <Typography variant="h5">{reportCard.summary.totalObtained} / {reportCard.summary.totalMax}</Typography>
                                        </Paper>
                                    </Grid>
                                    <Grid item xs={6} md={3}>
                                        <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc' }}>
                                            <Typography variant="caption" color="text.secondary" fontWeight={700}>PERCENTAGE</Typography>
                                            <Typography variant="h5" color="primary.main">{reportCard.summary.overallPercentage}%</Typography>
                                        </Paper>
                                    </Grid>
                                    <Grid item xs={6} md={3}>
                                        <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc' }}>
                                            <Typography variant="caption" color="text.secondary" fontWeight={700}>GRADE / GPA</Typography>
                                            <Typography variant="h5">{reportCard.summary.overallGrade} ({reportCard.summary.gpa})</Typography>
                                        </Paper>
                                    </Grid>
                                    <Grid item xs={6} md={3}>
                                        <Paper variant="outlined" sx={{ p: 2, bgcolor: '#f8fafc' }}>
                                            <Typography variant="caption" color="text.secondary" fontWeight={700}>ATTENDANCE</Typography>
                                            <Typography variant="h5">{reportCard.summary.attendancePercentage}%</Typography>
                                        </Paper>
                                    </Grid>
                                </Grid>

                                <TableContainer sx={{ overflowX: 'auto' }}>
                                    <Table>
                                        <TableHead>
                                            <StyledTableRow>
                                                <StyledTableCell>Subject</StyledTableCell>
                                                <StyledTableCell>Assessment</StyledTableCell>
                                                <StyledTableCell align="right">Marks</StyledTableCell>
                                                <StyledTableCell align="right">Max</StyledTableCell>
                                                <StyledTableCell align="right">%</StyledTableCell>
                                                <StyledTableCell align="center">Grade</StyledTableCell>
                                                <StyledTableCell>Remark</StyledTableCell>
                                                {(role === 'Admin' || role === 'Teacher') && (
                                                    <StyledTableCell align="center" className="no-print">Edit</StyledTableCell>
                                                )}
                                            </StyledTableRow>
                                        </TableHead>
                                        <TableBody>
                                            {reportCard.subjects.map((row) => (
                                                <StyledTableRow key={row.subId}>
                                                    <StyledTableCell>
                                                        <Typography variant="subtitle2" fontWeight={700}>{row.subName}</Typography>
                                                        <Typography variant="caption" color="text.secondary">{row.subCode}</Typography>
                                                    </StyledTableCell>
                                                    <StyledTableCell>{row.examName}</StyledTableCell>
                                                    <StyledTableCell align="right">
                                                        <strong>{row.marksObtained !== null ? row.marksObtained : '-'}</strong>
                                                    </StyledTableCell>
                                                    <StyledTableCell align="right">{row.maxMarks}</StyledTableCell>
                                                    <StyledTableCell align="right">{row.percentage !== null ? `${row.percentage}%` : '-'}</StyledTableCell>
                                                    <StyledTableCell align="center">
                                                        <Chip
                                                            size="small"
                                                            label={row.grade}
                                                            color={row.grade === 'F' ? 'error' : row.grade === '-' ? 'default' : 'success'}
                                                            variant="outlined"
                                                        />
                                                    </StyledTableCell>
                                                    <StyledTableCell>{row.remark}</StyledTableCell>
                                                    {(role === 'Admin' || role === 'Teacher') && (
                                                        <StyledTableCell align="center" className="no-print">
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                onClick={() => setGradeDialog({
                                                                    open: true,
                                                                    subId: row.subId,
                                                                    subName: row.subName,
                                                                    marksObtained: row.marksObtained ?? '',
                                                                    maxMarks: row.maxMarks,
                                                                })}
                                                            >
                                                                Update Marks
                                                            </Button>
                                                        </StyledTableCell>
                                                    )}
                                                </StyledTableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </TableContainer>

                                {chartData.length > 0 && (
                                    <Box sx={{ mt: 4 }} className="no-print">
                                        <Typography variant="h6" gutterBottom>Subject Performance Breakdown</Typography>
                                        <CustomBarChart chartData={chartData} dataKey="marksObtained" />
                                    </Box>
                                )}
                            </Paper>
                        </>
                    )}
                </Stack>
            )}

            {/* Schedule Exam Dialog */}
            <Dialog open={examDialogOpen} onClose={() => setExamDialogOpen(false)} maxWidth="sm" fullWidth>
                <form onSubmit={handleSaveExam}>
                    <DialogTitle>{editingExamId ? 'Edit Exam Schedule' : 'Schedule New Exam'}</DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={2} sx={{ mt: 0.5 }}>
                            {formError && <Alert severity="error">{formError}</Alert>}
                            <TextField
                                fullWidth
                                required
                                label="Exam Name"
                                placeholder="e.g. Final Examination 2026"
                                value={examForm.examName}
                                onChange={(e) => setExamForm({ ...examForm, examName: e.target.value })}
                            />
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <FormControl fullWidth required>
                                    <InputLabel>Class</InputLabel>
                                    <Select
                                        value={examForm.sclassName}
                                        label="Class"
                                        onChange={(e) => setExamForm({ ...examForm, sclassName: e.target.value, subject: '' })}
                                        disabled={role === 'Teacher'}
                                    >
                                        {classes.map((cls) => (
                                            <MenuItem key={cls._id} value={cls._id}>Class {cls.sclassName}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl fullWidth required disabled={!examForm.sclassName}>
                                    <InputLabel>Subject</InputLabel>
                                    <Select
                                        value={examForm.subject}
                                        label="Subject"
                                        onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })}
                                    >
                                        {classSubjects.map((sub) => (
                                            <MenuItem key={sub._id} value={sub._id}>{sub.subName}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            </Stack>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <TextField
                                    fullWidth
                                    required
                                    type="date"
                                    label="Exam Date"
                                    value={examForm.examDate}
                                    onChange={(e) => setExamForm({ ...examForm, examDate: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                                <TextField
                                    fullWidth
                                    label="Room / Hall"
                                    value={examForm.room}
                                    onChange={(e) => setExamForm({ ...examForm, room: e.target.value })}
                                />
                            </Stack>
                            <Stack direction="row" spacing={2}>
                                <TextField
                                    fullWidth
                                    type="time"
                                    label="Start Time"
                                    value={examForm.startTime}
                                    onChange={(e) => setExamForm({ ...examForm, startTime: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                                <TextField
                                    fullWidth
                                    type="time"
                                    label="End Time"
                                    value={examForm.endTime}
                                    onChange={(e) => setExamForm({ ...examForm, endTime: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Stack>
                            <Stack direction="row" spacing={2}>
                                <TextField
                                    fullWidth
                                    type="number"
                                    label="Max Marks"
                                    value={examForm.maxMarks}
                                    onChange={(e) => setExamForm({ ...examForm, maxMarks: e.target.value })}
                                />
                                <TextField
                                    fullWidth
                                    type="number"
                                    label="Passing Marks"
                                    value={examForm.passingMarks}
                                    onChange={(e) => setExamForm({ ...examForm, passingMarks: e.target.value })}
                                />
                            </Stack>
                            <TextField
                                fullWidth
                                label="Instructions (Optional)"
                                value={examForm.instructions}
                                onChange={(e) => setExamForm({ ...examForm, instructions: e.target.value })}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setExamDialogOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Saving...' : editingExamId ? 'Update Exam' : 'Schedule Exam'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Quick Update Marks Dialog */}
            <Dialog open={gradeDialog.open} onClose={() => setGradeDialog({ open: false, subId: '', subName: '', marksObtained: '', maxMarks: 100 })} maxWidth="xs" fullWidth>
                <form onSubmit={handleSaveStudentMarks}>
                    <DialogTitle>Update Marks — {gradeDialog.subName}</DialogTitle>
                    <DialogContent dividers>
                        <TextField
                            fullWidth
                            required
                            type="number"
                            label={`Marks Obtained (Max ${gradeDialog.maxMarks})`}
                            inputProps={{ min: 0, max: gradeDialog.maxMarks }}
                            value={gradeDialog.marksObtained}
                            onChange={(e) => setGradeDialog({ ...gradeDialog, marksObtained: e.target.value })}
                            sx={{ mt: 1 }}
                        />
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setGradeDialog({ open: false, subId: '', subName: '', marksObtained: '', maxMarks: 100 })}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Saving...' : 'Save Marks'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            <Popup message={popup.message} showPopup={popup.show} setShowPopup={(show) => setPopup((p) => ({ ...p, show }))} />
        </Container>
    );
};

export default ExamsAndReportCardPage;
