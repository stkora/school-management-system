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
    FormControlLabel,
    Grid,
    IconButton,
    InputLabel,
    MenuItem,
    Paper,
    Select,
    Stack,
    Switch,
    Table,
    TableBody,
    TableContainer,
    TableHead,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import PaymentOutlinedIcon from '@mui/icons-material/PaymentOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import apiClient from '../../config/apiClient';
import Popup from '../../components/Popup';
import { StyledTableCell, StyledTableRow } from '../../components/styles';

const STATUS_COLOR = {
    Paid: 'success',
    Partial: 'info',
    Pending: 'warning',
    Overdue: 'error',
};

const formatCurrency = (val) => `$${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

const FeesPage = ({ role }) => {
    const { currentUser } = useSelector((state) => state.user);
    const schoolId = role === 'Admin' ? currentUser?._id : currentUser?.school?._id;

    const [fees, setFees] = useState([]);
    const [summary, setSummary] = useState({ totalBilled: 0, totalCollected: 0, totalPending: 0, paidCount: 0, pendingCount: 0, overdueCount: 0 });
    const [classes, setClasses] = useState([]);
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);

    const [statusFilter, setStatusFilter] = useState('ALL');
    const [classFilter, setClassFilter] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');

    const [createOpen, setCreateOpen] = useState(false);
    const [createForm, setCreateForm] = useState({
        title: '',
        category: 'Tuition',
        amount: '',
        dueDate: '',
        applyToClass: false,
        sclassName: '',
        student: '',
        notes: '',
    });

    const [payDialog, setPayDialog] = useState({ open: false, fee: null });
    const [payForm, setPayForm] = useState({ amount: '', method: 'Online', note: '' });
    const [receiptDialog, setReceiptDialog] = useState({ open: false, fee: null });

    const [saving, setSaving] = useState(false);
    const [formError, setFormError] = useState('');
    const [popup, setPopup] = useState({ show: false, message: '' });

    const loadData = useCallback(async () => {
        if (!currentUser) return;
        setLoading(true);
        try {
            if (role === 'Admin') {
                const [feeRes, classRes, studentRes] = await Promise.all([
                    apiClient.get(`/FeeList/${schoolId}`),
                    apiClient.get(`/SclassList/${schoolId}`),
                    apiClient.get(`/Students/${schoolId}`),
                ]);
                setFees(Array.isArray(feeRes.data?.fees) ? feeRes.data.fees : []);
                setSummary(feeRes.data?.summary || { totalBilled: 0, totalCollected: 0, totalPending: 0, paidCount: 0, pendingCount: 0, overdueCount: 0 });
                setClasses(Array.isArray(classRes.data) ? classRes.data : []);
                setStudents(Array.isArray(studentRes.data) ? studentRes.data : []);
            } else {
                const feeRes = await apiClient.get(`/StudentFees/${currentUser._id}`);
                setFees(Array.isArray(feeRes.data?.fees) ? feeRes.data.fees : []);
                setSummary(feeRes.data?.summary || { totalBilled: 0, totalCollected: 0, totalPending: 0, paidCount: 0, pendingCount: 0, overdueCount: 0 });
            }
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to load fees' });
        } finally {
            setLoading(false);
        }
    }, [currentUser, role, schoolId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const filteredFees = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return fees.filter((fee) => {
            if (statusFilter !== 'ALL' && fee.effectiveStatus !== statusFilter) return false;
            if (role === 'Admin' && classFilter !== 'ALL') {
                const cId = fee.sclassName?._id || fee.sclassName;
                if (cId !== classFilter) return false;
            }
            if (q) {
                const haystack = `${fee.title} ${fee.category} ${fee.student?.name || ''} ${fee.student?.rollNum || ''}`.toLowerCase();
                if (!haystack.includes(q)) return false;
            }
            return true;
        });
    }, [fees, statusFilter, classFilter, searchQuery, role]);

    const openCreate = () => {
        const nextMonth = new Date(Date.now() + 14 * 86400000).toISOString().substring(0, 10);
        setCreateForm({
            title: '',
            category: 'Tuition',
            amount: '',
            dueDate: nextMonth,
            applyToClass: false,
            sclassName: classes[0]?._id || '',
            student: students[0]?._id || '',
            notes: '',
        });
        setFormError('');
        setCreateOpen(true);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            await apiClient.post('/FeeCreate', createForm);
            setCreateOpen(false);
            setPopup({ show: true, message: createForm.applyToClass ? 'Fee invoices generated for class.' : 'Fee invoice created.' });
            await loadData();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to create fee invoice');
        } finally {
            setSaving(false);
        }
    };

    const openPay = (fee) => {
        setPayForm({
            amount: String(fee.balance ?? Math.max(0, Number(fee.amount) - Number(fee.paidAmount || 0))),
            method: role === 'Student' ? 'Online' : 'Cash',
            note: '',
        });
        setFormError('');
        setPayDialog({ open: true, fee });
    };

    const handlePay = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFormError('');
        try {
            await apiClient.put(`/FeePay/${payDialog.fee._id}`, payForm);
            setPayDialog({ open: false, fee: null });
            setPopup({ show: true, message: 'Payment recorded successfully.' });
            await loadData();
        } catch (err) {
            setFormError(err.response?.data?.message || 'Unable to process payment');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this fee invoice?')) return;
        try {
            await apiClient.delete(`/Fee/${id}`);
            setPopup({ show: true, message: 'Fee invoice deleted.' });
            await loadData();
        } catch (err) {
            setPopup({ show: true, message: err.response?.data?.message || 'Unable to delete fee invoice' });
        }
    };

    const handleExportCsv = () => {
        const headers = ['Invoice Title', 'Category', 'Student', 'Roll No', 'Class', 'Amount', 'Paid', 'Balance', 'Due Date', 'Status'];
        const rows = filteredFees.map((fee) => [
            fee.title,
            fee.category || 'Tuition',
            fee.student?.name || currentUser?.name || '',
            fee.student?.rollNum ?? currentUser?.rollNum ?? '',
            fee.sclassName?.sclassName || currentUser?.sclassName?.sclassName || '',
            fee.amount,
            fee.paidAmount || 0,
            fee.balance,
            fee.dueDate ? new Date(fee.dueDate).toISOString().substring(0, 10) : '',
            fee.effectiveStatus,
        ]);
        const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `fee-ledger-${new Date().toISOString().substring(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Container maxWidth="xl" sx={{ py: 3 }}>
            <Paper sx={{ p: { xs: 2.5, md: 3 }, mb: 3 }} className="no-print">
                <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ md: 'center' }} justifyContent="space-between" spacing={2}>
                    <Box>
                        <Typography variant="overline" color="primary" fontWeight={700}>
                            Billing & Payments
                        </Typography>
                        <Typography variant="h4">
                            {role === 'Admin' ? 'Fee Management' : 'My Fee Invoices'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            {role === 'Admin'
                                ? 'Generate student or class-wide invoices, track collections, and record payments.'
                                : 'Review your tuition invoices, pay outstanding balances, and download receipts.'}
                        </Typography>
                    </Box>

                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <Button variant="outlined" startIcon={<DownloadOutlinedIcon />} onClick={handleExportCsv} disabled={!filteredFees.length}>
                            Export CSV
                        </Button>
                        {role === 'Admin' && (
                            <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
                                Create Fee Invoice
                            </Button>
                        )}
                    </Stack>
                </Stack>
            </Paper>

            <Grid container spacing={2.5} sx={{ mb: 3 }} className="no-print">
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2.5 }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                            Total Billed
                        </Typography>
                        <Typography variant="h4" sx={{ mt: 0.5 }}>{formatCurrency(summary.totalBilled)}</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2.5 }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                            Collected
                        </Typography>
                        <Typography variant="h4" color="success.main" sx={{ mt: 0.5 }}>{formatCurrency(summary.totalCollected)}</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2.5 }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                            Outstanding Balance
                        </Typography>
                        <Typography variant="h4" color="warning.main" sx={{ mt: 0.5 }}>{formatCurrency(summary.totalPending)}</Typography>
                    </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <Paper sx={{ p: 2.5 }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                            Overdue Invoices
                        </Typography>
                        <Typography variant="h4" color="error.main" sx={{ mt: 0.5 }}>{summary.overdueCount || 0}</Typography>
                    </Paper>
                </Grid>
            </Grid>

            <Paper sx={{ p: 2.5 }} className="no-print">
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2.5 }}>
                    <TextField
                        size="small"
                        label="Search invoice or student"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        sx={{ flexGrow: 1 }}
                    />
                    {role === 'Admin' && (
                        <FormControl size="small" sx={{ minWidth: 170 }}>
                            <InputLabel>Class</InputLabel>
                            <Select value={classFilter} label="Class" onChange={(e) => setClassFilter(e.target.value)}>
                                <MenuItem value="ALL">All Classes</MenuItem>
                                {classes.map((cls) => (
                                    <MenuItem key={cls._id} value={cls._id}>Class {cls.sclassName}</MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    )}
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <InputLabel>Status</InputLabel>
                        <Select value={statusFilter} label="Status" onChange={(e) => setStatusFilter(e.target.value)}>
                            <MenuItem value="ALL">All Statuses</MenuItem>
                            <MenuItem value="Pending">Pending</MenuItem>
                            <MenuItem value="Partial">Partial</MenuItem>
                            <MenuItem value="Paid">Paid</MenuItem>
                            <MenuItem value="Overdue">Overdue</MenuItem>
                        </Select>
                    </FormControl>
                </Stack>

                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                        <CircularProgress />
                    </Box>
                ) : filteredFees.length === 0 ? (
                    <Box sx={{ py: 5, textAlign: 'center' }}>
                        <ReceiptLongOutlinedIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 1 }} />
                        <Typography variant="h6">No Fee Invoices Found</Typography>
                        <Typography variant="body2" color="text.secondary">
                            {role === 'Admin' ? 'Create an invoice for a student or an entire class to get started.' : 'No fee invoices match your filters.'}
                        </Typography>
                    </Box>
                ) : (
                    <TableContainer sx={{ overflowX: 'auto' }}>
                        <Table>
                            <TableHead>
                                <StyledTableRow>
                                    <StyledTableCell>Invoice</StyledTableCell>
                                    {role === 'Admin' && <StyledTableCell>Student</StyledTableCell>}
                                    <StyledTableCell>Class</StyledTableCell>
                                    <StyledTableCell align="right">Amount</StyledTableCell>
                                    <StyledTableCell align="right">Paid</StyledTableCell>
                                    <StyledTableCell align="right">Balance</StyledTableCell>
                                    <StyledTableCell>Due Date</StyledTableCell>
                                    <StyledTableCell>Status</StyledTableCell>
                                    <StyledTableCell align="center">Actions</StyledTableCell>
                                </StyledTableRow>
                            </TableHead>
                            <TableBody>
                                {filteredFees.map((fee) => (
                                    <StyledTableRow key={fee._id}>
                                        <StyledTableCell>
                                            <Typography variant="subtitle2" fontWeight={700}>{fee.title}</Typography>
                                            <Typography variant="caption" color="text.secondary">{fee.category || 'Tuition'}</Typography>
                                        </StyledTableCell>
                                        {role === 'Admin' && (
                                            <StyledTableCell>
                                                <Typography variant="body2" fontWeight={600}>{fee.student?.name || '-'}</Typography>
                                                <Typography variant="caption" color="text.secondary">Roll #{fee.student?.rollNum ?? '-'}</Typography>
                                            </StyledTableCell>
                                        )}
                                        <StyledTableCell>Class {fee.sclassName?.sclassName || '-'}</StyledTableCell>
                                        <StyledTableCell align="right">{formatCurrency(fee.amount)}</StyledTableCell>
                                        <StyledTableCell align="right">{formatCurrency(fee.paidAmount)}</StyledTableCell>
                                        <StyledTableCell align="right"><strong>{formatCurrency(fee.balance)}</strong></StyledTableCell>
                                        <StyledTableCell>{fee.dueDate ? new Date(fee.dueDate).toISOString().substring(0, 10) : '-'}</StyledTableCell>
                                        <StyledTableCell>
                                            <Chip size="small" label={fee.effectiveStatus} color={STATUS_COLOR[fee.effectiveStatus] || 'default'} />
                                        </StyledTableCell>
                                        <StyledTableCell align="center">
                                            <Stack direction="row" justifyContent="center" spacing={0.75}>
                                                {fee.balance > 0 && (
                                                    <Button
                                                        size="small"
                                                        variant="contained"
                                                        startIcon={<PaymentOutlinedIcon />}
                                                        onClick={() => openPay(fee)}
                                                    >
                                                        {role === 'Admin' ? 'Record' : 'Pay'}
                                                    </Button>
                                                )}
                                                <Tooltip title="View Receipt & Payment History">
                                                    <IconButton size="small" color="primary" onClick={() => setReceiptDialog({ open: true, fee })}>
                                                        <ReceiptLongOutlinedIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                {role === 'Admin' && (
                                                    <Tooltip title="Delete Invoice">
                                                        <IconButton size="small" color="error" onClick={() => handleDelete(fee._id)}>
                                                            <DeleteOutlineIcon fontSize="small" />
                                                        </IconButton>
                                                    </Tooltip>
                                                )}
                                            </Stack>
                                        </StyledTableCell>
                                    </StyledTableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>

            {/* Create Fee Dialog */}
            <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
                <form onSubmit={handleCreate}>
                    <DialogTitle>Create Fee Invoice</DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={2} sx={{ mt: 0.5 }}>
                            {formError && <Alert severity="error">{formError}</Alert>}
                            <TextField
                                fullWidth
                                required
                                label="Invoice Title"
                                placeholder="e.g. Term 1 Tuition Fee"
                                value={createForm.title}
                                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                            />
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                                <FormControl fullWidth>
                                    <InputLabel>Category</InputLabel>
                                    <Select
                                        value={createForm.category}
                                        label="Category"
                                        onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })}
                                    >
                                        {['Tuition', 'Exam', 'Transport', 'Library', 'Lab', 'Other'].map((cat) => (
                                            <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                                <TextField
                                    fullWidth
                                    required
                                    type="number"
                                    label="Amount ($)"
                                    value={createForm.amount}
                                    onChange={(e) => setCreateForm({ ...createForm, amount: e.target.value })}
                                />
                            </Stack>
                            <TextField
                                fullWidth
                                required
                                type="date"
                                label="Due Date"
                                value={createForm.dueDate}
                                onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
                                InputLabelProps={{ shrink: true }}
                            />
                            <FormControlLabel
                                control={
                                    <Switch
                                        checked={createForm.applyToClass}
                                        onChange={(e) => setCreateForm({ ...createForm, applyToClass: e.target.checked })}
                                    />
                                }
                                label="Apply invoice to every student in a class"
                            />
                            {createForm.applyToClass ? (
                                <FormControl fullWidth required>
                                    <InputLabel>Class</InputLabel>
                                    <Select
                                        value={createForm.sclassName}
                                        label="Class"
                                        onChange={(e) => setCreateForm({ ...createForm, sclassName: e.target.value })}
                                    >
                                        {classes.map((cls) => (
                                            <MenuItem key={cls._id} value={cls._id}>Class {cls.sclassName}</MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            ) : (
                                <FormControl fullWidth required>
                                    <InputLabel>Student</InputLabel>
                                    <Select
                                        value={createForm.student}
                                        label="Student"
                                        onChange={(e) => setCreateForm({ ...createForm, student: e.target.value })}
                                    >
                                        {students.map((st) => (
                                            <MenuItem key={st._id} value={st._id}>
                                                {st.name} (Roll #{st.rollNum} • Class {st.sclassName?.sclassName || '-'})
                                            </MenuItem>
                                        ))}
                                    </Select>
                                </FormControl>
                            )}
                            <TextField
                                fullWidth
                                label="Notes (Optional)"
                                value={createForm.notes}
                                onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Saving...' : 'Generate Invoice'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Record Payment Dialog */}
            <Dialog open={payDialog.open} onClose={() => setPayDialog({ open: false, fee: null })} maxWidth="xs" fullWidth>
                <form onSubmit={handlePay}>
                    <DialogTitle>Record Fee Payment</DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={2} sx={{ mt: 0.5 }}>
                            {formError && <Alert severity="error">{formError}</Alert>}
                            <Typography variant="body2" color="text.secondary">
                                Invoice: <strong>{payDialog.fee?.title}</strong> • Balance: <strong>{formatCurrency(payDialog.fee?.balance)}</strong>
                            </Typography>
                            <TextField
                                fullWidth
                                required
                                type="number"
                                label="Payment Amount ($)"
                                value={payForm.amount}
                                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                            />
                            <FormControl fullWidth>
                                <InputLabel>Payment Method</InputLabel>
                                <Select
                                    value={payForm.method}
                                    label="Payment Method"
                                    onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                                >
                                    {['Online', 'Card', 'Bank Transfer', 'Cash'].map((m) => (
                                        <MenuItem key={m} value={m}>{m}</MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                            <TextField
                                fullWidth
                                label="Reference / Note (Optional)"
                                value={payForm.note}
                                onChange={(e) => setPayForm({ ...payForm, note: e.target.value })}
                            />
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ p: 2 }}>
                        <Button onClick={() => setPayDialog({ open: false, fee: null })}>Cancel</Button>
                        <Button type="submit" variant="contained" disabled={saving}>
                            {saving ? 'Processing...' : 'Confirm Payment'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Receipt Dialog */}
            <Dialog open={receiptDialog.open} onClose={() => setReceiptDialog({ open: false, fee: null })} maxWidth="sm" fullWidth>
                <DialogTitle>Fee Receipt & Payment History</DialogTitle>
                <DialogContent dividers>
                    {receiptDialog.fee && (
                        <Stack spacing={2}>
                            <Box sx={{ p: 2, bgcolor: '#f8fafc', borderRadius: 2 }}>
                                <Typography variant="h6" fontWeight={700}>{receiptDialog.fee.title}</Typography>
                                <Typography variant="body2" color="text.secondary">
                                    Student: {receiptDialog.fee.student?.name || currentUser?.name} • Class {receiptDialog.fee.sclassName?.sclassName || currentUser?.sclassName?.sclassName}
                                </Typography>
                                <Divider sx={{ my: 1.5 }} />
                                <Stack direction="row" justifyContent="space-between">
                                    <Typography variant="body2">Billed: <strong>{formatCurrency(receiptDialog.fee.amount)}</strong></Typography>
                                    <Typography variant="body2">Paid: <strong>{formatCurrency(receiptDialog.fee.paidAmount)}</strong></Typography>
                                    <Typography variant="body2">Balance: <strong>{formatCurrency(receiptDialog.fee.balance)}</strong></Typography>
                                </Stack>
                            </Box>
                            <Typography variant="subtitle2" fontWeight={700}>Transactions</Typography>
                            {!receiptDialog.fee.payments?.length ? (
                                <Typography variant="body2" color="text.secondary">No payments recorded yet.</Typography>
                            ) : (
                                receiptDialog.fee.payments.map((payment, idx) => (
                                    <Paper key={idx} variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                                        <Stack direction="row" justifyContent="space-between" alignItems="center">
                                            <Box>
                                                <Typography variant="subtitle2" fontWeight={700}>
                                                    {formatCurrency(payment.amount)} via {payment.method}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary">
                                                    {new Date(payment.paidAt).toLocaleString()} {payment.note ? `• ${payment.note}` : ''}
                                                </Typography>
                                            </Box>
                                            <Chip size="small" label={payment.recordedBy || 'Verified'} color="success" variant="outlined" />
                                        </Stack>
                                    </Paper>
                                ))
                            )}
                        </Stack>
                    )}
                </DialogContent>
                <DialogActions sx={{ p: 2 }} className="no-print">
                    <Button startIcon={<PrintOutlinedIcon />} onClick={() => window.print()}>Print</Button>
                    <Button variant="contained" onClick={() => setReceiptDialog({ open: false, fee: null })}>Close</Button>
                </DialogActions>
            </Dialog>

            <Popup message={popup.message} showPopup={popup.show} setShowPopup={(show) => setPopup((p) => ({ ...p, show }))} />
        </Container>
    );
};

export default FeesPage;
