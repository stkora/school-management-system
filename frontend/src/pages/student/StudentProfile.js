import React from 'react';
import styled from 'styled-components';
import { Card, CardContent, Typography, Grid, Box, Avatar, Container, Paper, Chip, Stack, Button } from '@mui/material';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';

const StudentProfile = () => {
    const { currentUser } = useSelector((state) => state.user);

    const sclassName = currentUser?.sclassName;
    const studentSchool = currentUser?.school;

    return (
        <Container maxWidth="md" sx={{ py: 3 }}>
            <StyledPaper elevation={0}>
                <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12}>
                        <Box display="flex" justifyContent="center">
                            <Avatar alt="Student Avatar" sx={{ width: 110, height: 110, bgcolor: 'primary.main', fontSize: '2.5rem', fontWeight: 700 }}>
                                {String(currentUser?.name || 'S').charAt(0).toUpperCase()}
                            </Avatar>
                        </Box>
                    </Grid>
                    <Grid item xs={12}>
                        <Stack alignItems="center" spacing={0.75}>
                            <Typography variant="h5" component="h2" textAlign="center" fontWeight={700}>
                                {currentUser?.name}
                            </Typography>
                            <Chip label={`Roll No: ${currentUser?.rollNum ?? '-'}`} color="primary" variant="outlined" size="small" />
                            <Typography variant="body1" color="text.secondary">
                                Class {sclassName?.sclassName || '-'} • {studentSchool?.schoolName || '-'}
                            </Typography>
                        </Stack>
                    </Grid>
                </Grid>
            </StyledPaper>
            <Card>
                <CardContent sx={{ p: 3 }}>
                    <Typography variant="h6" gutterBottom fontWeight={700}>
                        Account Information
                    </Typography>
                    <Grid container spacing={2} sx={{ mb: 2 }}>
                        <Grid item xs={12} sm={6}>
                            <Typography variant="body2" color="text.secondary">Email</Typography>
                            <Typography variant="subtitle1" fontWeight={600}>{currentUser?.email || 'Not provided'}</Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <Typography variant="body2" color="text.secondary">Role</Typography>
                            <Typography variant="subtitle1" fontWeight={600}>{currentUser?.role || 'Student'}</Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <Typography variant="body2" color="text.secondary">Class</Typography>
                            <Typography variant="subtitle1" fontWeight={600}>Class {sclassName?.sclassName || '-'}</Typography>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <Typography variant="body2" color="text.secondary">School</Typography>
                            <Typography variant="subtitle1" fontWeight={600}>{studentSchool?.schoolName || '-'}</Typography>
                        </Grid>
                    </Grid>
                    <Stack direction="row" spacing={1.5} flexWrap="wrap" gap={1}>
                        <Button component={Link} to="/Student/exams" variant="contained" size="small">
                            View Report Card
                        </Button>
                        <Button component={Link} to="/Student/fees" variant="outlined" size="small">
                            View Fee Invoices
                        </Button>
                    </Stack>
                </CardContent>
            </Card>
        </Container>
    );
};

export default StudentProfile;

const StyledPaper = styled(Paper)`
  padding: 28px;
  margin-bottom: 20px;
`;
