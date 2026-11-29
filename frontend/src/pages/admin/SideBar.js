import * as React from 'react';
import { Divider, ListItemButton, ListItemIcon, ListItemText, ListSubheader } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';

import HomeIcon from "@mui/icons-material/Home";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import ReportIcon from '@mui/icons-material/Report';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';

const SideBar = () => {
    const location = useLocation();
    const isHome = location.pathname === '/' || location.pathname === '/Admin/dashboard';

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
                {navItem('/Admin/classes', 'Classes', <ClassOutlinedIcon color={location.pathname.startsWith('/Admin/classes') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/classes'))}
                {navItem('/Admin/subjects', 'Subjects', <AssignmentIcon color={location.pathname.startsWith('/Admin/subjects') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/subjects'))}
                {navItem('/Admin/teachers', 'Teachers', <SupervisorAccountOutlinedIcon color={location.pathname.startsWith('/Admin/teachers') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/teachers'))}
                {navItem('/Admin/students', 'Students', <PersonOutlineIcon color={location.pathname.startsWith('/Admin/students') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/students'))}
                {navItem('/Admin/timetable', 'Timetable', <CalendarMonthOutlinedIcon color={location.pathname.startsWith('/Admin/timetable') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/timetable'))}
                {navItem('/Admin/assignments', 'Assignments', <AssignmentTurnedInOutlinedIcon color={location.pathname.startsWith('/Admin/assignments') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/assignments'))}
                {navItem('/Admin/fees', 'Fees', <PaymentsOutlinedIcon color={location.pathname.startsWith('/Admin/fees') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/fees'))}
                {navItem('/Admin/exams', 'Exams & Grades', <AssessmentOutlinedIcon color={location.pathname.startsWith('/Admin/exams') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/exams'))}
                {navItem('/Admin/notices', 'Notices', <AnnouncementOutlinedIcon color={location.pathname.startsWith('/Admin/notices') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/notices'))}
                {navItem('/Admin/complains', 'Complains', <ReportIcon color={location.pathname.startsWith('/Admin/complains') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/complains'))}
            </React.Fragment>
            <Divider sx={{ my: 1 }} />
            <React.Fragment>
                <ListSubheader component="div" inset>
                    User
                </ListSubheader>
                {navItem('/Admin/profile', 'Profile', <AccountCircleOutlinedIcon color={location.pathname.startsWith('/Admin/profile') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Admin/profile'))}
                {navItem('/logout', 'Logout', <ExitToAppIcon color={location.pathname.startsWith('/logout') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/logout'))}
            </React.Fragment>
        </>
    );
};

export default SideBar;
