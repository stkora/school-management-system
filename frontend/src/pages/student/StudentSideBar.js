import * as React from 'react';
import { Divider, ListItemButton, ListItemIcon, ListItemText, ListSubheader } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';

import HomeIcon from '@mui/icons-material/Home';
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';

const StudentSideBar = () => {
    const location = useLocation();
    const isHome = location.pathname === '/' || location.pathname === '/Student/dashboard';

    const navItem = (to, label, icon, active) => (
        <ListItemButton component={Link} to={to} selected={active}>
            <ListItemIcon sx={{ color: active ? 'primary.main' : 'inherit' }}>
                {icon}
            </ListItemIcon>
            <ListItemText primary={label} />
        </ListItemButton>
    );

    return (
        <>
            <React.Fragment>
                {navItem('/', 'Home', <HomeIcon color={isHome ? 'primary' : 'inherit'} />, isHome)}
                {navItem('/Student/subjects', 'Subjects', <AssignmentIcon color={location.pathname.startsWith('/Student/subjects') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/subjects'))}
                {navItem('/Student/timetable', 'Timetable', <CalendarMonthOutlinedIcon color={location.pathname.startsWith('/Student/timetable') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/timetable'))}
                {navItem('/Student/assignments', 'Assignments', <AssignmentTurnedInOutlinedIcon color={location.pathname.startsWith('/Student/assignments') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/assignments'))}
                {navItem('/Student/exams', 'Exams & Report Card', <AssessmentOutlinedIcon color={location.pathname.startsWith('/Student/exams') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/exams'))}
                {navItem('/Student/fees', 'Fees', <PaymentsOutlinedIcon color={location.pathname.startsWith('/Student/fees') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/fees'))}
                {navItem('/Student/attendance', 'Attendance', <ClassOutlinedIcon color={location.pathname.startsWith('/Student/attendance') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/attendance'))}
                {navItem('/Student/complain', 'Complain', <AnnouncementOutlinedIcon color={location.pathname.startsWith('/Student/complain') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/complain'))}
            </React.Fragment>
            <Divider sx={{ my: 1 }} />
            <React.Fragment>
                <ListSubheader component="div" inset>
                    User
                </ListSubheader>
                {navItem('/Student/profile', 'Profile', <AccountCircleOutlinedIcon color={location.pathname.startsWith('/Student/profile') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Student/profile'))}
                {navItem('/logout', 'Logout', <ExitToAppIcon color={location.pathname.startsWith('/logout') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/logout'))}
            </React.Fragment>
        </>
    );
};

export default StudentSideBar;
