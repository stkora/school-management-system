import React, { useState } from 'react';
import { Box, Avatar, Menu, MenuItem, ListItemIcon, Divider, IconButton, Tooltip, Typography } from '@mui/material';
import { Logout } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';

const AccountMenu = () => {
    const [anchorEl, setAnchorEl] = useState(null);
    const open = Boolean(anchorEl);
    const { currentRole, currentUser } = useSelector(state => state.user);

    const handleClick = (event) => {
        setAnchorEl(event.currentTarget);
    };
    const handleClose = () => {
        setAnchorEl(null);
    };

    const initial = currentUser?.name ? String(currentUser.name).charAt(0).toUpperCase() : 'U';

    return (
        <>
            <Box sx={{ display: 'flex', alignItems: 'center', textAlign: 'center' }}>
                <Tooltip title="Account settings">
                    <IconButton
                        onClick={handleClick}
                        size="small"
                        sx={{ ml: 1 }}
                        aria-controls={open ? 'account-menu' : undefined}
                        aria-haspopup="true"
                        aria-expanded={open ? 'true' : undefined}
                    >
                        <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontWeight: 700, fontSize: '0.95rem' }}>
                            {initial}
                        </Avatar>
                    </IconButton>
                </Tooltip>
            </Box>
            <Menu
                anchorEl={anchorEl}
                id="account-menu"
                open={open}
                onClose={handleClose}
                onClick={handleClose}
                PaperProps={{
                    elevation: 0,
                    sx: styles.styledPaper,
                }}
                transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
            >
                <Box sx={{ px: 2, py: 1 }}>
                    <Typography variant="subtitle2" fontWeight={700} noWrap>
                        {currentUser?.name || 'User'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap>
                        {currentRole} {currentUser?.schoolName ? `• ${currentUser.schoolName}` : currentUser?.school?.schoolName ? `• ${currentUser.school.schoolName}` : ''}
                    </Typography>
                </Box>
                <Divider />
                <MenuItem component={Link} to={`/${currentRole}/profile`}>
                    <Avatar sx={{ bgcolor: 'primary.light' }} />
                    Profile
                </MenuItem>
                <Divider />
                <MenuItem component={Link} to="/logout">
                    <ListItemIcon>
                        <Logout fontSize="small" />
                    </ListItemIcon>
                    Logout
                </MenuItem>
            </Menu>
        </>
    );
};

export default AccountMenu;

const styles = {
    styledPaper: {
        overflow: 'visible',
        minWidth: 200,
        filter: 'drop-shadow(0px 6px 20px rgba(23, 32, 51, 0.14))',
        mt: 1.5,
        '& .MuiAvatar-root': {
            width: 30,
            height: 30,
            ml: -0.5,
            mr: 1.2,
        },
        '&:before': {
            content: '""',
            display: 'block',
            position: 'absolute',
            top: 0,
            right: 14,
            width: 10,
            height: 10,
            bgcolor: 'background.paper',
            transform: 'translateY(-50%) rotate(45deg)',
            zIndex: 0,
        },
    }
};
