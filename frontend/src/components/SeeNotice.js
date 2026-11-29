import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { getAllNotices } from '../redux/noticeRelated/noticeHandle';
import { Box, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import TableViewTemplate from './TableViewTemplate';

const SeeNotice = () => {
    const dispatch = useDispatch();
    const { currentUser, currentRole } = useSelector(state => state.user);
    const { noticesList, loading, error, response } = useSelector((state) => state.notice);

    const schoolId = currentRole === "Admin" ? currentUser?._id : currentUser?.school?._id;

    useEffect(() => {
        if (schoolId) {
            dispatch(getAllNotices(schoolId, "Notice"));
        }
    }, [dispatch, schoolId]);

    if (error) {
        console.log(error);
    }

    const noticeColumns = [
        { id: 'title', label: 'Title', minWidth: 170 },
        { id: 'details', label: 'Details', minWidth: 220 },
        { id: 'date', label: 'Date', minWidth: 130 },
    ];

    const noticeRows = Array.isArray(noticesList)
        ? noticesList.map((notice) => {
            const date = new Date(notice.date);
            const dateString = date.toString() !== "Invalid Date" ? date.toISOString().substring(0, 10) : "Invalid Date";
            return {
                title: notice.title,
                details: notice.details,
                date: dateString,
                id: notice._id,
            };
        })
        : [];

    return (
        <Box>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                <Stack direction="row" alignItems="center" spacing={1.25}>
                    <CampaignOutlinedIcon color="primary" />
                    <Typography variant="h6" fontWeight={700}>
                        School Notices
                    </Typography>
                </Stack>
                <Chip
                    size="small"
                    label={`${noticeRows.length} ${noticeRows.length === 1 ? 'Notice' : 'Notices'}`}
                    color="primary"
                    variant="outlined"
                />
            </Stack>
            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress size={28} />
                </Box>
            ) : response || noticeRows.length === 0 ? (
                <Box sx={{ py: 3, textAlign: 'center', color: 'text.secondary' }}>
                    <Typography variant="body2">No notices to show right now.</Typography>
                </Box>
            ) : (
                <Paper elevation={0} sx={{ width: '100%', overflow: 'hidden', borderRadius: 2 }}>
                    <TableViewTemplate columns={noticeColumns} rows={noticeRows} />
                </Paper>
            )}
        </Box>
    );
};

export default SeeNotice;
