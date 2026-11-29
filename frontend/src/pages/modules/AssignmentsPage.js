import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import {
    Alert,
    Box,
    Button,
    Card,
    CardContent,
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
    Link as MuiLink,
    MenuItem,
    Paper,
    Select,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import GradingOutlinedIcon from '@mui/icons-material/GradingOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import apiClient from '../../config/apiClient';
import Popup from '../../components/Popup';

const AssignmentsPage = ({ role }) => {
    const { currentUser } = useSelector((state) => state.user);
    const schoolId = role === 'Admin' ? currentUser?._id : currentUser?.school?._id;

    const [assignments, setAssignments] = useState([]);
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [classFilter, setClassFilter] = useState('ALL');

    const [createOpen, setCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState({
        title: '',
        description: '',
        sclassName: '',
        subject: '',
        dueDate: '',
        maxMarks: 100,
    });
    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');

    // Student submission dialog
    const [submitDialog, setSubmitDialog] = useState({ open: false, assignment: null });
    const [submissionForm, setSubmissionForm] = useState({ content: '', attachmentUrl: '' });

    // Teacher/Admin submissions review dialog
    const [reviewDialog, setReviewDialog] = useState({ open: false, assignment: null, data: null, loading: false });
    const [gradeEdits, setGradeEdits] = useState({});
    const [popup, setPopup] = useState({ show: false, message: '' });

    const loadData = useCallback(async () => {
        if (!currentUser) return;
        setLoading(true);
        try {
            if (role === 'Student' && currentUser.sclassName?._id) {
                const res = await apiClient.get(`/AssignmentClass/${currentUser.sclassName._id}`);
                setAssignments(Array.isArray(res.data) ? res.data : []);
            } else if (role === 'Teacher') {
                const classId = currentUser.teachSclass?._id;
                const [assignRes, subjectRes] = await Promise.all([
                    apiClient.get(`/AssignmentList/${schoolId}`, { params: classId ? { sclassName: classId } : {} }),
                    classId ? apiClient.get(`/ClassSubjects/${classId}`) : Promise.resolve({ data: [] }),
                ]);
                setAssignments(Array.isArray(assignRes.data) ? assignRes.data : []);
                setSubjects(Array.isArray(subjectRes.data) ? subjectRes.data : []);
                if (currentUser.teachSclass) {
                    setClasses([currentUser.teachSclass]);
                }
            } else if (role === 'Admin') {
                const [assignRes, classRes, subjectRes] = await Promise.all([
                    apiClient.get(`/AssignmentList/${schoolId}`),
                    apiClient.get(`/SclassList/${schoolId}`),
                    apiClient.get(`/AllSubjects/${schoolId}`),
                ]);
                setAssignments(Array.isArray(assignRes.data) ? assignRes.data : []);
                setClasses(Array.isArray(classRes.data) ? classRes.data : []);
                setSubjects(Array.isArray(subjectRes.data) ? subjectRes.data : []);
            }
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to load assignments' });
        } finally {
            setLoading(false);
        }
    }, [currentUser, role, schoolId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const filteredAssignments = useMemo(() => {
        return assignments.filter((item) => {
            if (role === 'Admin' && classFilter !== 'ALL') {
                const cId = item.sclassName?._id || item.sclassName;
                if (cId !== classFilter) return false;
            }
            if (role === 'Student' && statusFilter !== 'ALL') {
                const sub = item.mySubmission;
                if (statusFilter === 'Pending' && sub) return false;
                if (statusFilter === 'Submitted' && (!sub || sub.status === 'Graded')) return false;
                if (statusFilter === 'Graded' && (!sub || sub.status !== 'Graded')) return false;
            }
            return true;
        });
    }, [assignments, role, classFilter, statusFilter]);

    const availableSubjects = useMemo(() => {
        if (!createForm.sclassName) return [];
        return subjects.filter((s) => (s.sclassName?._id || s.sclassName) === createForm.sclassName);
    }, [subjects, createForm.sclassName]);

    const openCreate = () => {
        const defaultClass = role === 'Teacher'
            ? (currentUser.teachSclass?._id || '')
            : (classes[0]?._id || '');
        const defaultSubject = role === 'Teacher' ? (currentUser.teachSubject?._id || '') : '';
        const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().substring(0, 10);
        setCreateForm({
            title: '',
            description: '',
            sclassName: defaultClass,
            subject: defaultSubject,
            dueDate: nextWeek,
            maxMarks: 100,
        });
        setFormError('');
        setCreateOpen(true);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            await apiClient.post('/AssignmentCreate', createForm);
            setCreateOpen(false);
            setPopup({ show: true, message: 'Assignment published successfully.' });
            await loadData();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to create assignment');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this assignment and all student submissions?')) return;
        try {
            await apiClient.delete(`/Assignment/${id}`);
            setPopup({ show: true, message: 'Assignment deleted.' });
            await loadData();
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to delete assignment' });
        }
    };

    const openStudentSubmit = (assignment) => {
        setSubmissionForm({
            content: assignment.mySubmission?.content || '',
            attachmentUrl: assignment.mySubmission?.attachmentUrl || '',
        });
        setFormError('');
        setSubmitDialog({ open: true, assignment });
    };

    const handleStudentSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            await apiClient.post(`/AssignmentSubmit/${submitDialog.assignment._id}`, submissionForm);
            setSubmitDialog({ open: false, assignment: null });
            setPopup({ show: true, message: 'Assignment submitted successfully!' });
            await loadData();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to submit assignment');
        } finally {
            setSaving(false);
        }
    };

    const openReview = async (assignment) => {
        setReviewDialog({ open: true, assignment, data: null, loading: true });
        try {
            const { data } = await apiClient.get(`/AssignmentSubmissions/${assignment._id}`);
            const initialGrades = {};
            (data.submissions || []).forEach((sub) => {
                initialGrades[sub._id] = {
                    marks: sub.marks ?? '',
                    feedback: sub.feedback || '',
                };
            });
            setGradeEdits(initialGrades);
            setReviewDialog({ open: true, assignment, data, loading: false });
        } catch (err) {
            setReviewDialog({ open: false, assignment: null, data: null, loading: false });
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to load submissions' });
        }
    };

    const handleSaveGrade = async (submissionId) => {
        const entry = gradeEdits[submissionId] || {};
        try {
            const { data: updated } = await apiClient.put(`/SubmissionGrade/${submissionId}`, {
                marks: entry.marks,
                feedback: entry.feedback,
            });
            setReviewDialog((prev) => ({
                ...prev,
                data: {
                    ...prev.data,
                    submissions: prev.data.submissions.map((s) => (s._id === submissionId ? updated : s)),
                },
            }));
            setPopup({ show: true, message: 'Submission graded successfully.' });
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to save grade' });
        }
    };

    const stats = useMemo(() => {
        const now = new Date();
        if (role === 'Student') {
            const pending = assignments.filter((a) => !a.mySubmission).length;
            const graded = assignments.filter((a) => a.mySubmission?.status === 'Graded').length;
            return [
                { label: 'Total Assignments', value: assignments.length, color: 'primary.main' },
                { label: 'Pending Submission', value: pending, color: 'warning.main' },
                { label: 'Graded', value: graded, color: 'success.main' },
            ];
        }
        const active = assignments.filter((a) => new Date(a.dueDate) >= now).length;
        const totalSubs = assignments.reduce((acc, a) => acc + (a.submissionCount || 0), 0);
        return [
            { label: 'Published Assignments', value: assignments.length, color: 'primary.main' },
            { label: 'Open / Upcoming', value: active, color: 'secondary.main' },
            { label: 'Total Submissions', value: totalSubs, color: 'success.main' },
        ];
    }, [assignments, role]);

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Paper sx={{ p: { xs: 2.5, md: 3 }, mb: 3 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography variant="overline" color="primary" fontWeight={700}>
                            Coursework & Homework
                        </Typography>
                        <Typography variant="h4">Assignments Portal</Typography>
                        <Typography variant="body2" color="text.secondary">
                            {role === 'Student'
                                ? 'View homework deadlines, submit your work, and inspect teacher feedback.'
                                : 'Publish assignments, track class submissions, and grade student work.'}
                        </Typography>
                    </Box>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        {role === 'Admin' && (
                            <FormControl size="small" sx={{ minWidth: 180 }}>
                                <InputLabel>Filter Class</InputLabel>
                                <Select
                                    value={classFilter}
                                    label="Filter Class"
                                    onChange={(e) => setClassFilter(e.target.value)}
                                >
                                    <MenuItem value="ALL">All Classes</MenuItem>
                                    {classes.map((cls) => (
                                        <MenuItem key={cls._id} value={cls._id}>Class {cls.sclassName}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        )}
                        {role === 'Student' && (
                            <FormControl size="small" sx={{ minWidth: 170 }}>
                                <InputLabel>Status</InputLabel>
                                <Select
                                    value={statusFilter}
                                    label="Status"
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                >
                                    <MenuItem value="ALL">All</MenuItem>
                                    <MenuItem value="Pending">Pending</MenuItem>
                                    <MenuItem value="Submitted">Submitted</MenuItem>
                                    <MenuItem value="Graded">Graded</MenuItem>
                                </Select>
                            </FormControl>
                        )}
                        {(role === 'Admin' || role === 'Teacher') && (
                            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                                New Assignment
                            </Button>
                        )}
                    </Stack>
                </Stack>
            </Paper>

            <Grid container spacing={2.5} sx={{ mb: 3 }}>
                {stats.map((stat) => (
                    <Grid item xs={12} sm={4} key={stat.label}>
                        <Paper sx={{ p: 2.5 }}>
                            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                                {stat.label}
                            </Typography>
                            <Typography variant="h4" sx={{ mt: 0.5, color: stat.color }}>
                                {stat.value}
                            </Typography>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : filteredAssignments.length === 0 ? (
                <Paper sx={{ p: 5, textAlign: 'center' }}>
                    <AssignmentOutlinedIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="h6">No Assignments Found</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {role === 'Student'
                            ? 'You are all caught up! No matching homework assignments right now.'
                            : 'Create an assignment to distribute homework to your class.'}
                    </Typography>
                    {(role === 'Admin' || role === 'Teacher') && (
                        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                            Create Assignment
                        </Button>
                    )}
                </Paper>
            ) : (
                <Grid container spacing={2.5}>
                    {filteredAssignments.map((item) => {
                        const dueDate = new Date(item.dueDate);
                        const isPastDue = dueDate < new Date(new Date().toDateString());
                        const mySub = item.mySubmission;
                        return (
                            <Grid item xs={12} md={6} key={item._id}>
                                <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column', borderRadius: 4 }}>
                                    <CardContent sx={{ flexGrow: 1, p: 2.75 }}>
                                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                                            <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.5}>
                                                <Chip size="small" label={item.subject?.subName || 'Subject'} color="primary" variant="outlined" />
                                                <Chip size="small" label={`Class ${item.sclassName?.sclassName || '-'}`} variant="outlined" />
                                                {role === 'Student' ? (
                                                    mySub ? (
                                                        <Chip
                                                            size="small"
                                                            icon={<CheckCircleOutlineIcon />}
                                                            label={mySub.status === 'Graded' ? `Graded: ${mySub.marks}/${item.maxMarks}` : 'Submitted'}
                                                            color={mySub.status === 'Graded' ? 'success' : 'info'}
                                                        />
                                                    ) : (
                                                        <Chip
                                                            size="small"
                                                            label={isPastDue ? 'Overdue' : 'Pending'}
                                                            color={isPastDue ? 'error' : 'warning'}
                                                        />
                                                    )
                                                ) : (
                                                    <Chip
                                                        size="small"
                                                        label={`${item.submissionCount || 0} Submissions`}
                                                        color="secondary"
                                                        variant="outlined"
                                                    />
                                                )}
                                            </Stack>
                                            {(role === 'Admin' || role === 'Teacher') && (
                                                <Tooltip title="Delete assignment">
                                                    <IconButton size="small" color="error" onClick={() => handleDelete(item._id)}>
                                                        <DeleteOutlineIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                        </Stack>

                                        <Typography variant="h6" fontWeight={700} sx={{ mt: 1.5 }}>
                                            {item.title}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, whiteSpace: 'pre-line' }}>
                                            {item.description}
                                        </Typography>

                                        <Divider sx={{ my: 2 }} />

                                        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                                            <Box>
                                                <Typography variant="caption" color="text.secondary" display="block">
                                                    Due: <strong>{dueDate.toISOString().substring(0, 10)}</strong> • Max Marks: <strong>{item.maxMarks}</strong>
                                                </Typography>
                                                {item.teacher?.name && (
                                                    <Typography variant="caption" color="text.secondary">
                                                        Assigned by {item.teacher.name}
                                                    </Typography>
                                                )}
                                            </Box>

                                            {role === 'Student' ? (
                                                <Button
                                                    variant={mySub ? 'outlined' : 'contained'}
                                                    size="small"
                                                    startIcon={<UploadFileOutlinedIcon />}
                                                    onClick={() => openStudentSubmit(item)}
                                                >
                                                    {mySub ? 'View / Update Submission' : 'Submit Work'}
                                                </Button>
                                            ) : (
                                                <Button
                                                    variant="contained"
                                                    size="small"
                                                    startIcon={<GradingOutlinedIcon />}
                                                    onClick={() => openReview(item)}
                                                >
                                                    Review Submissions
                                                </Button>
                                            )}
                                        </Stack>

                                        {role === 'Student' && mySub?.status === 'Graded' && mySub.feedback && (
                                            <Alert severity="success" sx={{ mt: 2 }}>
                                                <strong>Teacher Feedback:</strong> {mySub.feedback}
                                            </Alert>
                                        )}
                                    </CardContent>
                                </Card>
                            </Grid>
                        );
                    })}
                </Grid>
            )}

            {/* Create Assignment Dialog */}
            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <form onSubmit={handleCreate}>
                    <DialogTitle>Create New Assignment</DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={2} sx={{ mt: 0.5 }}>
                            {formError && <Alert severity="error">{formError}</Alert>}
                            <TextField
                                fullWidth
                                required
                                label="Assignment Title"
                                value={createForm.title}
                                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                            />
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <FormControl fullWidth required>
                                    <InputLabel>Class</InputLabel>
                                    <Select
                                        value={createForm.sclassName}
                                        label="Class"
                                        onChange={(e) => setCreateForm({ ...createForm, sclassName: e.target.value, subject: '' })}
                                        disabled={role === 'Teacher'}
                                    >
                                        {classes.map((cls) => (
                                            <MenuItem key={cls._id} value={cls._id}>Class {cls.sclassName}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <FormControl fullWidth required disabled={!createForm.sclassName}>
                                    <InputLabel>Subject</InputLabel>
                                    <Select
                                        value={createForm.subject}
                                        label="Subject"
                                        onChange={(e) => setCreateForm({ ...createForm, subject: e.target.value })}
                                    >
                                        {availableSubjects.map((sub) => (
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
                                    label="Due Date"
                                    value={createForm.dueDate}
                                    onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                                <TextField
                                    fullWidth
                                    required
                                    type="number"
                                    label="Max Marks"
                                    value={createForm.maxMarks}
                                    onChange={(e) => setCreateForm({ ...createForm, maxMarks: e.target.value })}
                                />
                            </Stack>
                            <TextField
                                fullWidth
                                required
                                multiline
                                rows={4}
                                label="Instructions & Deliverables"
                                value={createForm.description}
                                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Publishing...' : 'Publish Assignment'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Student Submit Dialog */}
            <Dialog open={submitDialog.open} onClose={() => setSubmitDialog({ open: false, assignment: null })} maxWidth="sm" fullWidth>
                <form onSubmit={handleStudentSubmit}>
                    <DialogTitle>Submit: {submitDialog.assignment?.title}</DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={2} sx={{ mt: 0.5 }}>
                            {formError && <Alert severity="error">{formError}</Alert>}
                            <TextField
                                fullWidth
                                required
                                multiline
                                rows={5}
                                label="Your Answer / Submission Notes"
                                placeholder="Write your solution, summary, or notes for your teacher..."
                                value={submissionForm.content}
                                onChange={(e) => setSubmissionForm({ ...submissionForm, content: e.target.value })}
                            />
                            <TextField
                                fullWidth
                                label="Attachment / Document URL (Optional)"
                                placeholder="https://drive.google.com/..."
                                value={submissionForm.attachmentUrl}
                                onChange={(e) => setSubmissionForm({ ...submissionForm, attachmentUrl: e.target.value })}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setSubmitDialog({ open: false, assignment: null })}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Submitting...' : 'Submit Assignment'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Review & Grade Submissions Dialog */}
            <Dialog open={reviewDialog.open} onClose={() => setReviewDialog({ open: false, assignment: null, data: null, loading: false })} maxWidth="md" fullWidth>
                <DialogTitle>
                    Submissions — {reviewDialog.assignment?.title}
                </DialogTitle>
                <DialogContent dividers>
                    {reviewDialog.loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
                            <CircularProgress />
                        </Box>
                    ) : !reviewDialog.data?.submissions?.length ? (
                        <Typography color="text.secondary" align="center" sx={{ py: 4 }}>
                            No student submissions received yet ({reviewDialog.data?.totalStudents || 0} students in class).
                        </Typography>
                    ) : (
                        <Stack spacing={2}>
                            <Typography variant="body2" color="text.secondary">
                                {reviewDialog.data.submissions.length} of {reviewDialog.data.totalStudents} students have submitted.
                            </Typography>
                            {reviewDialog.data.submissions.map((sub) => (
                                <Paper key={sub._id} variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
                                    <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" spacing={1} sx={{ mb: 1 }}>
                                        <Box>
                                            <Typography variant="subtitle1" fontWeight={700}>
                                                {sub.student?.name || 'Student'} (Roll #{sub.student?.rollNum ?? '-'})
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                Submitted {new Date(sub.submittedAt).toLocaleString()}
                                            </Typography>
                                        </Box>
                                        <Chip
                                            size="small"
                                            label={sub.status === 'Graded' ? `Graded: ${sub.marks}/${reviewDialog.assignment?.maxMarks}` : 'Pending Review'}
                                            color={sub.status === 'Graded' ? 'success' : 'warning'}
                                        />
                                    </Stack>
                                    <Typography variant="body2" sx={{ mb: 1, whiteSpace: 'pre-line', bgcolor: '#f8fafc', p: 1.5, borderRadius: 2 }}>
                                        {sub.content}
                                    </Typography>
                                    {sub.attachmentUrl && (
                                        <Typography variant="body2" sx={{ mb: 1.5 }}>
                                            Attachment:{' '}
                                            <MuiLink href={sub.attachmentUrl} target="_blank" rel="noopener noreferrer">
                                                {sub.attachmentUrl}
                                            </MuiLink>
                                        </Typography>
                                    )}
                                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                                        <TextField
                                            size="small"
                                            type="number"
                                            label={`Marks (/${reviewDialog.assignment?.maxMarks})`}
                                            sx={{ width: { xs: '100%', sm: 160 } }}
                                            value={gradeEdits[sub._id]?.marks ?? ''}
                                            onChange={(e) => setGradeEdits((prev) => ({
                                                ...prev,
                                                [sub._id]: { ...prev[sub._id], marks: e.target.value },
                                            }))}
                                        />
                                        <TextField
                                            size="small"
                                            fullWidth
                                            label="Feedback"
                                            value={gradeEdits[sub._id]?.feedback ?? ''}
                                            onChange={(e) => setGradeEdits((prev) => ({
                                                ...prev,
                                                [sub._id]: { ...prev[sub._id], feedback: e.target.value },
                                            }))}
                                        />
                                        <Button variant="contained" size="small" onClick={() => handleSaveGrade(sub._id)} sx={{ flexShrink: 0 }}>
                                            Save Grade
                                        </Button>
                                    </Stack>
                                </Paper>
                            ))}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setReviewDialog({ open: false, assignment: null, data: null, loading: false })}>
                        Close
                    </Button>
                </DialogActions>
            </Dialog>

            <Popup message={popup.message} showPopup={popup.show} setShowPopup={(show) => setPopup((p) => ({ ...p, show }))} />
        </Container>
    );
};

export default AssignmentsPage;
