import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Box, Divider, IconButton, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import { setCurrentPage } from '../redux/sidebarSlice.js';
import theme from '../Themes/theme.jsx';
import { popupPageZoomSx, tallPopupSx } from '../styles/styles.js';
import NewBadge from './NewBadge.jsx';
import PesuMaxMark from './PesuMaxMark.jsx';
import ThemeModeButton from './ThemeModeButton.jsx';
import ResourceNotificationsButton from './Notifications/ResourceNotificationsButton.jsx';
import Home from '../Pages/Home.jsx';
import CourseMaterial from '../Pages/CourseMaterial.jsx';
import KnowYourFaculty from '../Pages/KnowYourFaculty.jsx';
import Attendance from '../Pages/Attendance.jsx';
import GPACalculator from '../Pages/GPACalculator.jsx';
import PYQ from '../Pages/PYQ.jsx';
import Settings from '../Pages/Settings.jsx';
import Appearance from '../Pages/Appearance.jsx';
import Notifications from '../Pages/Notifications.jsx';
import Changelog from '../Pages/Changelog.jsx';

const PAGES = {
    home: Home,
    courseMaterial: CourseMaterial,
    knowYourFaculty: KnowYourFaculty,
    attendance: Attendance,
    gpaCalculator: GPACalculator,
    pyq: PYQ,
    settings: Settings,
    appearance: Appearance,
    notifications: Notifications,
    changelog: Changelog,
};

const compactHeaderSx = tallPopupSx({
    padding: "12px 16px",
    "& .pesu-max-header-brand": { gap: "12px" },
    "& .pesu-max-header-brand > svg": { width: "52px", height: "52px" },
    "& .pesu-max-header-title": { fontSize: "22px" },
});

const compactActionsSx = {
    "& .MuiIconButton-root": { padding: "6px" },
    "& .MuiSvgIcon-root": { fontSize: "24px" },
    ...tallPopupSx({
        gap: "8px",
        "& .MuiIconButton-root": { padding: "8px" },
        "& .MuiSvgIcon-root": { fontSize: "32px" },
        "& .MuiBadge-badge": { fontSize: "10px", height: "16px" },
    }),
};

const AppPanel = ({ compact = false }) => {
    const dispatch = useDispatch();
    const currentPage = useSelector((state) => state.sidebar.currentPage);
    const Page = PAGES[currentPage] || Home;

    return (
        <Box
            sx={{
                paddingTop: "0px",
                paddingBottom: "5px",
                paddingLeft: "15px",
                paddingRight: "15px",
                height: "100%",
                display: "flex",
                flexDirection: "column",
            }}
        >
            <Box
                sx={[{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginLeft: "-15px",
                    marginRight: "-15px",
                    padding: compact ? "4px 12px" : "8px 12px",
                }, compact && compactHeaderSx]}
            >
                <Box className="pesu-max-header-brand" sx={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <PesuMaxMark size={compact ? 36 : 48} />
                    <Typography className="pesu-max-header-title" sx={{ fontWeight: 'bold', color: theme.colors.secondary, fontSize: compact ? '16px' : '18px' }}>
                        PESU-MAX
                    </Typography>
                </Box>
                <Box sx={[{ display: "flex", alignItems: "center", gap: "4px" }, compact && compactActionsSx]}>
                    <ThemeModeButton />
                    <ResourceNotificationsButton />
                    <IconButton
                        onClick={() => dispatch(setCurrentPage("settings"))}
                        aria-label="Open settings"
                        size="large"
                        sx={{ color: theme.colors.secondary }}
                    >
                        <NewBadge>
                            <SettingsIcon fontSize="large" />
                        </NewBadge>
                    </IconButton>
                </Box>
            </Box>
            <Divider
                sx={{
                    marginLeft: "-15px",
                    marginRight: "-15px",
                    borderColor: theme.colors.secondary,
                    borderWidth: "1.5px",
                }}
            />
            <Box
                sx={[{
                    flex: 1,
                    minHeight: 0,
                    minWidth: 0,
                    overflow: "hidden",
                    display: "flex",
                    "& > *": {
                        flex: 1,
                        minWidth: 0,
                        width: "100%",
                    },
                }, Page !== Home && popupPageZoomSx]}
            >
                <Page />
            </Box>
        </Box>
    );
};

export default AppPanel;
