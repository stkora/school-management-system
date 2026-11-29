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
    FormControl,
    Grid,
    IconButton,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    Stack,
    Tab,
    Tabs,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import RoomOutlinedIcon from '@mui/icons-material/RoomOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import apiClient from '../../config/apiClient';
import Popup from '../../components/Popup';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const initialForm = {
    sclassName: '',
    subject: '',
    teacher: '',
    dayOfWeek: 'Monday',
    startTime: '09:00',
    endTime: '09:45',
    room: '',
};

const TimetablePage = ({ role }) => {
    const { currentUser } = useSelector((state) => state.user);
    const schoolId = role === 'Admin' ? currentUser?._id : currentUser?.school?._id;
    const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    const [slots, setSlots] = useState([]);
    const [classes, setClasses] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const [teachers, setTeachers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [selectedClass, setSelectedClass] = useState('ALL');
    const [teacherScope, setTeacherScope] = useState('mine');
    const [viewMode, setViewMode] = useState('grid');

    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [formError, setFormError] = useState('');
    const [popup, setPopup] = useState({ show: false, message: '' });

    const loadData = useCallback(async () => {
        if (!currentUser) return;
        setLoading(true);
        try {
            if (role === 'Admin') {
                const [slotRes, classRes, subjectRes, teacherRes] = await Promise.all([
                    apiClient.get(`/TimetableList/${schoolId}`),
                    apiClient.get(`/SclassList/${schoolId}`),
                    apiClient.get(`/AllSubjects/${schoolId}`),
                    apiClient.get(`/Teachers/${schoolId}`),
                ]);
                setSlots(Array.isArray(slotRes.data) ? slotRes.data : []);
                setClasses(Array.isArray(classRes.data) ? classRes.data : []);
                setSubjects(Array.isArray(subjectRes.data) ? subjectRes.data : []);
                setTeachers(Array.isArray(teacherRes.data) ? teacherRes.data : []);
            } else if (role === 'Teacher') {
                const endpoint = teacherScope === 'mine'
                    ? `/TimetableTeacher/${currentUser._id}`
                    : `/TimetableClass/${currentUser.teachSclass?._id}`;
                const slotRes = await apiClient.get(endpoint);
                setSlots(Array.isArray(slotRes.data) ? slotRes.data : []);
            } else if (role === 'Student' && currentUser.sclassName?._id) {
                const slotRes = await apiClient.get(`/TimetableClass/${currentUser.sclassName._id}`);
                setSlots(Array.isArray(slotRes.data) ? slotRes.data : []);
            }
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to load timetable' });
        } finally {
            setLoading(false);
        }
    }, [currentUser, role, schoolId, teacherScope]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const filteredSlots = useMemo(() => {
        if (role !== 'Admin' || selectedClass === 'ALL') return slots;
        return slots.filter((slot) => (slot.sclassName?._id || slot.sclassName) === selectedClass);
    }, [slots, role, selectedClass]);

    const classSubjects = useMemo(() => {
        if (!form.sclassName) return [];
        return subjects.filter((sub) => (sub.sclassName?._id || sub.sclassName) === form.sclassName);
    }, [subjects, form.sclassName]);

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...initialForm,
            sclassName: selectedClass !== 'ALL' ? selectedClass : (classes[0]?._id || ''),
        });
        setFormError('');
        setDialogOpen(true);
    };

    const openEdit = (slot) => {
        setEditingId(slot._id);
        setForm({
            sclassName: slot.sclassName?._id || slot.sclassName || '',
            subject: slot.subject?._id || slot.subject || '',
            teacher: slot.teacher?._id || slot.teacher || '',
            dayOfWeek: slot.dayOfWeek || 'Monday',
            startTime: slot.startTime || '09:00',
            endTime: slot.endTime || '09:45',
            room: slot.room || '',
        });
        setFormError('');
        setDialogOpen(true);
    };

    const handleSubjectChange = (subjectId) => {
        const matched = subjects.find((s) => s._id === subjectId);
        const defaultTeacher = matched?.teacher?._id || matched?.teacher || '';
        setForm((prev) => ({
            ...prev,
            subject: subjectId,
            teacher: defaultTeacher || prev.teacher,
        }));
    };

    const handleSave = async (event) => {
        event.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            if (editingId) {
                await apiClient.put(`/Timetable/${editingId}`, form);
                setPopup({ show: true, message: 'Timetable period updated successfully.' });
            } else {
                await apiClient.post('/TimetableCreate', form);
                setPopup({ show: true, message: 'Timetable period added successfully.' });
            }
            setDialogOpen(false);
            await loadData();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to save timetable period');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this timetable period?')) return;
        try {
            await apiClient.delete(`/Timetable/${id}`);
            setPopup({ show: true, message: 'Timetable period deleted.' });
            await loadData();
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to delete period' });
        }
    };

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Paper sx={{ p: { xs: 2.5, md: 3 }, mb: 3 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography variant="overline" color="primary" fontWeight={700}>
                            Academic Schedule
                        </Typography>
                        <Typography variant="h4">
                            {role === 'Student'
                                ? `Class ${currentUser?.sclassName?.sclassName || ''} Timetable`
                                : role === 'Teacher'
                                    ? 'Teaching Timetable'
                                    : 'School Timetable'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Weekly class schedule with automatic period & teacher conflict detection.
                        </Typography>
                    </Box>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                        {role === 'Admin' && (
                            <FormControl size="small" sx={{ minWidth: 190 }}>
                                <InputLabel>Filter by Class</InputLabel>
                                <Select
                                    value={selectedClass}
                                    label="Filter by Class"
                                    onChange={(e) => setSelectedClass(e.target.value)}
                                >
                                    <MenuItem value="ALL">All Classes</MenuItem>
                                    {classes.map((cls) => (
                                        <MenuItem key={cls._id} value={cls._id}>
                                            Class {cls.sclassName}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        )}
                        {role === 'Teacher' && (
                            <Tabs
                                value={teacherScope}
                                onChange={(_, val) => setTeacherScope(val)}
                                sx={{ minHeight: 36, '& .MuiTab-root': { minHeight: 36, py: 0.5 } }}
                            >
                                <Tab value="mine" label="My Periods" />
                                <Tab value="class" label={`Class ${currentUser?.teachSclass?.sclassName || ''}`} />
                            </Tabs>
                        )}
                        <Tabs
                            value={viewMode}
                            onChange={(_, val) => setViewMode(val)}
                            sx={{ minHeight: 36, '& .MuiTab-root': { minHeight: 36, py: 0.5 } }}
                        >
                            <Tab value="grid" label="Weekly Grid" />
                            <Tab value="list" label="List View" />
                        </Tabs>
                        {role === 'Admin' && (
                            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                                Add Period
                            </Button>
                        )}
                    </Stack>
                </Stack>
            </Paper>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>
            ) : filteredSlots.length === 0 ? (
                <Paper sx={{ p: 5, textAlign: 'center' }}>
                    <CalendarMonthOutlinedIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="h6" gutterBottom>
                        No Timetable Periods Scheduled
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        {role === 'Admin'
                            ? 'Add periods for your classes to build the weekly timetable.'
                            : 'No periods have been published for this schedule yet.'}
                    </Typography>
                    {role === 'Admin' && (
                        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                            Schedule First Period
                        </Button>
                    )}
                </Paper>
            ) : viewMode === 'grid' ? (
                <Grid container spacing={2.5}>
                    {DAYS.map((day) => {
                        const daySlots = filteredSlots.filter((slot) => slot.dayOfWeek === day);
                        const isToday = day === todayName;
                        return (
                            <Grid item xs={12} sm={6} lg={4} key={day}>
                                <Paper
                                    sx={{
                                        p: 2,
                                        height: '100%',
                                        border: isToday ? '2px solid #4f46e5' : undefined,
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                                        <Typography variant="h6" fontWeight={700}>
                                            {day}
                                        </Typography>
                                        <Stack direction="row" spacing={1}>
                                            {isToday && <Chip label="Today" size="small" color="primary" />}
                                            <Chip label={`${daySlots.length} periods`} size="small" variant="outlined" />
                                        </Stack>
                                    </Stack>

                                    {daySlots.length === 0 ? (
                                        <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
                                            No classes scheduled
                                        </Typography>
                                    ) : (
                                        <Stack spacing={1.5}>
                                            {daySlots.map((slot) => (
                                                <Card
                                                    key={slot._id}
                                                    variant="outlined"
                                                    sx={{
                                                        borderRadius: 3,
                                                        borderColor: 'rgba(79, 70, 229, 0.16)',
                                                        bgcolor: '#fafbff',
                                                    }}
                                                >
                                                    <CardContent sx={{ p: 1.75, '&:last-child': { pb: 1.75 } }}>
                                                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
                                                            <Box>
                                                                <Chip
                                                                    icon={<AccessTimeOutlinedIcon />}
                                                                    label={`${slot.startTime} - ${slot.endTime}`}
                                                                    size="small"
                                                                    color="primary"
                                                                    variant="outlined"
                                                                    sx={{ mb: 1 }}
                                                                />
                                                                <Typography variant="subtitle1" fontWeight={700}>
                                                                    {slot.subject?.subName || 'Subject'}
                                                                    {slot.subject?.subCode ? ` (${slot.subject.subCode})` : ''}
                                                                </Typography>
                                                                <Stack direction="row" flexWrap="wrap" gap={1.5} sx={{ mt: 0.5 }}>
                                                                    <Typography variant="caption" color="text.secondary">
                                                                        Class {slot.sclassName?.sclassName || '-'}
                                                                    </Typography>
                                                                    {slot.teacher?.name && (
                                                                        <Stack direction="row" alignItems="center" spacing={0.4}>
                                                                            <PersonOutlineOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                {slot.teacher.name}
                                                                            </Typography>
                                                                        </Stack>
                                                                    )}
                                                                    {slot.room && (
                                                                        <Stack direction="row" alignItems="center" spacing={0.4}>
                                                                            <RoomOutlinedIcon sx={{ fontSize: 14, color: 'text.secondary' }} />
                                                                            <Typography variant="caption" color="text.secondary">
                                                                                {slot.room}
                                                                            </Typography>
                                                                        </Stack>
                                                                    )}
                                                                </Stack>
                                                            </Box>
                                                            {role === 'Admin' && (
                                                                <Stack direction="row">
                                                                    <Tooltip title="Edit period">
                                                                        <IconButton size="small" onClick={() => openEdit(slot)}>
                                                                            <EditOutlinedIcon fontSize="small" />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                    <Tooltip title="Delete period">
                                                                        <IconButton size="small" color="error" onClick={() => handleDelete(slot._id)}>
                                                                            <DeleteOutlineIcon fontSize="small" />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                </Stack>
                                                            )}
                                                        </Stack>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </Stack>
                                    )}
                                </Paper>
                            </Grid>
                        );
                    })}
                </Grid>
            ) : (
                <Paper sx={{ p: 2 }}>
                    <Stack spacing={1.25}>
                        {filteredSlots.map((slot) => (
                            <Card key={slot._id} variant="outlined" sx={{ borderRadius: 2.5 }}>
                                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
                                    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ sm: 'center' }} justifyContent="space-between" spacing={1}>
                                        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                                            <Chip label={slot.dayOfWeek} color={slot.dayOfWeek === todayName ? 'primary' : 'default'} size="small" />
                                            <Typography variant="body2" fontWeight={700}>
                                                {slot.startTime} - {slot.endTime}
                                            </Typography>
                                            <Typography variant="subtitle2" fontWeight={700}>
                                                {slot.subject?.subName}
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                Class {slot.sclassName?.sclassName}
                                            </Typography>
                                            {slot.teacher?.name && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Teacher: {slot.teacher.name}
                                                </Typography>
                                            )}
                                            {slot.room && (
                                                <Typography variant="body2" color="text.secondary">
                                                    Room: {slot.room}
                                                </Typography>
                                            )}
                                        </Stack>
                                        {role === 'Admin' && (
                                            <Stack direction="row" spacing={0.5}>
                                                <IconButton size="small" onClick={() => openEdit(slot)}>
                                                    <EditOutlinedIcon fontSize="small" />
                                                </IconButton>
                                                <IconButton size="small" color="error" onClick={() => handleDelete(slot._id)}>
                                                    <DeleteOutlineIcon fontSize="small" />
                                                </IconButton>
                                            </Stack>
                                        )}
                                    </Stack>
                                </CardContent>
                            </Card>
                        ))}
                    </Stack>
                </Paper>
            )}

            <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
                <form onSubmit={handleSave}>
                    <DialogTitle>{editingId ? 'Edit Timetable Period' : 'Schedule Timetable Period'}</DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={2} sx={{ mt: 0.5 }}>
                            {formError && <Alert severity="error">{formError}</Alert>}
                            <FormControl fullWidth required>
                                <InputLabel>Class</InputLabel>
                                <Select
                                    value={form.sclassName}
                                    label="Class"
                                    onChange={(e) => setForm({ ...form, sclassName: e.target.value, subject: '' })}
                                >
                                    {classes.map((cls) => (
                                        <MenuItem key={cls._id} value={cls._id}>
                                            Class {cls.sclassName}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth required disabled={!form.sclassName}>
                                <InputLabel>Subject</InputLabel>
                                <Select
                                    value={form.subject}
                                    label="Subject"
                                    onChange={(e) => handleSubjectChange(e.target.value)}
                                >
                                    {classSubjects.map((sub) => (
                                        <MenuItem key={sub._id} value={sub._id}>
                                            {sub.subName} ({sub.subCode})
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth>
                                <InputLabel>Teacher (Optional)</InputLabel>
                                <Select
                                    value={form.teacher}
                                    label="Teacher (Optional)"
                                    onChange={(e) => setForm({ ...form, teacher: e.target.value })}
                                >
                                    <MenuItem value="">Unassigned</MenuItem>
                                    {teachers.map((t) => (
                                        <MenuItem key={t._id} value={t._id}>
                                            {t.name}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <FormControl fullWidth required>
                                <InputLabel>Day of Week</InputLabel>
                                <Select
                                    value={form.dayOfWeek}
                                    label="Day of Week"
                                    onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
                                >
                                    {DAYS.map((day) => (
                                        <MenuItem key={day} value={day}>{day}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <Stack direction="row" spacing={2}>
                                <TextField
                                    fullWidth
                                    required
                                    type="time"
                                    label="Start Time"
                                    value={form.startTime}
                                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                                <TextField
                                    fullWidth
                                    required
                                    type="time"
                                    label="End Time"
                                    value={form.endTime}
                                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Stack>
                            <TextField
                                fullWidth
                                label="Room / Lab"
                                placeholder="e.g. Room 204 or Physics Lab"
                                value={form.room}
                                onChange={(e) => setForm({ ...form, room: e.target.value })}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Saving...' : editingId ? 'Update Period' : 'Add Period'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            <Popup message={popup.message} showPopup={popup.show} setShowPopup={(show) => setPopup((p) => ({ ...p, show }))} />
        </Container>
    );
};

export default TimetablePage;
