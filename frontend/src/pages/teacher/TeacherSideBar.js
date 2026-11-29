import * as React from 'react';
import { Divider, ListItemButton, ListItemIcon, ListItemText, ListSubheader } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';

import HomeIcon from '@mui/icons-material/Home';
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AccountCircleOutlinedIcon from "@mui/icons-material/AccountCircleOutlined";
import AnnouncementOutlinedIcon from '@mui/icons-material/AnnouncementOutlined';
import ClassOutlinedIcon from '@mui/icons-material/ClassOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import { useSelector } from 'react-redux';

const TeacherSideBar = () => {
    const { currentUser } = useSelector((state) => state.user);
    const sclassName = currentUser?.teachSclass;
    const location = useLocation();
    const isHome = location.pathname === '/' || location.pathname === '/Teacher/dashboard';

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
                {navItem('/Teacher/class', `Class ${sclassName?.sclassName || ''}`, <ClassOutlinedIcon color={location.pathname.startsWith('/Teacher/class') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Teacher/class'))}
                {navItem('/Teacher/timetable', 'Timetable', <CalendarMonthOutlinedIcon color={location.pathname.startsWith('/Teacher/timetable') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Teacher/timetable'))}
                {navItem('/Teacher/assignments', 'Assignments', <AssignmentTurnedInOutlinedIcon color={location.pathname.startsWith('/Teacher/assignments') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Teacher/assignments'))}
                {navItem('/Teacher/exams', 'Exams & Grades', <AssessmentOutlinedIcon color={location.pathname.startsWith('/Teacher/exams') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Teacher/exams'))}
                {navItem('/Teacher/complain', 'Complain', <AnnouncementOutlinedIcon color={location.pathname.startsWith('/Teacher/complain') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Teacher/complain'))}
            </React.Fragment>
            <Divider sx={{ my: 1 }} />
            <React.Fragment>
                <ListSubheader component="div" inset>
                    User
                </ListSubheader>
                {navItem('/Teacher/profile', 'Profile', <AccountCircleOutlinedIcon color={location.pathname.startsWith('/Teacher/profile') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/Teacher/profile'))}
                {navItem('/logout', 'Logout', <ExitToAppIcon color={location.pathname.startsWith('/logout') ? 'primary' : 'inherit'} />, location.pathname.startsWith('/logout'))}
            </React.Fragment>
        </>
    );
};

export default TeacherSideBar;
