import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Drawer } from '@mui/material';
import { closeSidebar } from '../redux/sidebarSlice.js';
import theme from '../Themes/theme.jsx';
import AppPanel from './AppPanel.jsx';

const Sidebar = () => {
    const dispatch = useDispatch();
    const isOpen = useSelector((state) => state.sidebar.isOpen);

    return (
        <Drawer
            anchor="right"
            open={isOpen}
            onClose={() => dispatch(closeSidebar())}
            slotProps={{
                backdrop: {
                    sx: { backgroundColor: 'transparent' }
                }
            }}
            sx={{
                "& .MuiDrawer-paper": {
                    width: "400px",
                    borderTopLeftRadius: "32px",
                    borderBottomLeftRadius: "32px",
                    backgroundColor: theme.colors.panel,
                    backdropFilter: "blur(5px)",
                },
            }}
        >
            <AppPanel />
        </Drawer>
    );
}

export default Sidebar;
