import {
    TableCell,
    TableRow,
    styled,
    tableCellClasses,
    Drawer as MuiDrawer,
    AppBar as MuiAppBar,
} from "@mui/material";

const drawerWidth = 240

export const StyledTableCell = styled(TableCell)(({ theme }) => ({
    [`&.${tableCellClasses.head}`]: {
        backgroundColor: '#1e293b',
        color: '#f8fafc',
        fontWeight: 600,
        fontSize: 13,
        letterSpacing: '0.03em',
        textTransform: 'uppercase',
        borderBottom: 'none',
    },
    [`&.${tableCellClasses.body}`]: {
        fontSize: 14,
        color: '#172033',
        borderColor: 'rgba(23, 32, 51, 0.06)',
    },
}));

export const StyledTableRow = styled(TableRow)(({ theme }) => ({
    '&:nth-of-type(odd)': {
        backgroundColor: '#f8fafc',
    },
    '&:hover': {
        backgroundColor: '#eef2ff !important',
    },
    // hide last border
    '&:last-child td, &:last-child th': {
        border: 0,
    },
}));

export const AppBar = styled(MuiAppBar, {
    shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
    background: 'rgba(255, 255, 255, 0.92)',
    backdropFilter: 'blur(18px)',
    borderBottom: '1px solid rgba(23, 32, 51, 0.08)',
    boxShadow: '0 4px 18px rgba(23, 32, 51, 0.04)',
    color: '#172033',
    zIndex: theme.zIndex.drawer + 1,
    transition: theme.transitions.create(['width', 'margin'], {
        easing: theme.transitions.easing.sharp,
        duration: theme.transitions.duration.leavingScreen,
    }),
    ...(open && {
        [theme.breakpoints.up('sm')]: {
            marginLeft: drawerWidth,
            width: `calc(100% - ${drawerWidth}px)`,
        },
        transition: theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
        }),
    }),
}));

export const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' })(
    ({ theme, open }) => ({
        '& .MuiDrawer-paper': {
            position: 'relative',
            whiteSpace: 'nowrap',
            width: drawerWidth,
            borderRight: '1px solid rgba(23, 32, 51, 0.08)',
            background: 'rgba(255, 255, 255, 0.98)',
            boxShadow: '8px 0 30px rgba(23, 32, 51, 0.035)',
            transition: theme.transitions.create('width', {
                easing: theme.transitions.easing.sharp,
                duration: theme.transitions.duration.enteringScreen,
            }),
            boxSizing: 'border-box',
            ...(!open && {
                overflowX: 'hidden',
                transition: theme.transitions.create('width', {
                    easing: theme.transitions.easing.sharp,
                    duration: theme.transitions.duration.leavingScreen,
                }),
                width: theme.spacing(7),
                [theme.breakpoints.up('sm')]: {
                    width: theme.spacing(9),
                },
            }),
            [theme.breakpoints.down('sm')]: {
                position: 'fixed',
                width: drawerWidth,
            },
        },
    }),
);