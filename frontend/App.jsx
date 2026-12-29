import { useEffect, useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from "@mui/material";
import { Provider } from "react-redux";
import { store } from "./redux/store.jsx";
import Sidebar from "./components/SideBar.jsx";
import CircularButton from "./components/CircularButton.jsx";
import { PESU_SESSION_EXPIRED_KEY } from "../src/helpers/pesuAPI.js";
import { ACADEMY_APP_PATH_PREFIX } from "../src/content/academyPage.js";
import { ACADEMY_BASE_URL } from "../src/helpers/academyAuth.js";
import { probeSession } from "../src/services/academySession.js";
import theme from "./Themes/theme.jsx";
import { dialogPaperSx } from "./styles/styles.js";

const isSignedInPage = () => window.location.pathname.startsWith(ACADEMY_APP_PATH_PREFIX);
const LOGIN_URL = `${ACADEMY_BASE_URL}/`;
const REDIRECT_SECONDS = 3;

const clearExpiredFlag = () => new Promise((resolve) => {
    chrome.storage.local.remove(PESU_SESSION_EXPIRED_KEY, resolve);
});

// "checking" -> confirm with PESU before acting on the flag, since a single
// failed request (a stray 500) is not proof that the session is gone.
// "expired" -> counting down to the login page. "unknown" -> could not reach PESU.
const App = () => {
    const [status, setStatus] = useState("idle");
    const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

    useEffect(() => {
        if (!isSignedInPage()) {
            chrome.storage.local.remove(PESU_SESSION_EXPIRED_KEY);
            return undefined;
        }

        let cancelled = false;
        const confirmExpiry = async () => {
            setStatus("checking");
            const alive = await probeSession().catch(() => null);
            if (cancelled) return;
            if (alive === true) {
                await clearExpiredFlag();
                setStatus("idle");
            } else {
                setSecondsLeft(REDIRECT_SECONDS);
                setStatus(alive === false ? "expired" : "unknown");
            }
        };

        chrome.storage.local.get(PESU_SESSION_EXPIRED_KEY, (result) => {
            if (result[PESU_SESSION_EXPIRED_KEY] === true) void confirmExpiry();
        });

        const listener = (changes, areaName) => {
            if (areaName !== "local" || !changes[PESU_SESSION_EXPIRED_KEY]) return;
            if (changes[PESU_SESSION_EXPIRED_KEY].newValue === true) void confirmExpiry();
            else setStatus("idle");
        };

        chrome.storage.onChanged.addListener(listener);
        return () => {
            cancelled = true;
            chrome.storage.onChanged.removeListener(listener);
        };
    }, []);

    useEffect(() => {
        if (status !== "expired") return undefined;
        if (secondsLeft <= 0) {
            window.location.assign(LOGIN_URL);
            return undefined;
        }
        const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
        return () => clearTimeout(timer);
    }, [status, secondsLeft]);

    const goToLogin = () => {
        window.location.assign(LOGIN_URL);
    };

    const reloadPage = () => {
        clearExpiredFlag().then(() => window.location.reload());
    };

    const open = status === "expired" || status === "unknown";

    return (
        <Provider store={store}>
            <CircularButton/>
            <Sidebar/>
            <Dialog
                open={open}
                disableEscapeKeyDown
                PaperProps={{
                    sx: {
                        ...dialogPaperSx,
                        border: `1px solid ${theme.colors.line}`
                    }
                }}
            >
                <DialogTitle sx={{ color: theme.colors.secondary, fontWeight: 700 }}>
                    {status === "expired" ? "Session expired" : "Can't reach PESU Academy"}
                </DialogTitle>
                <DialogContent>
                    <DialogContentText sx={{ color: theme.colors.secondary }}>
                        {status === "expired"
                            ? `Your PESU Academy session has ended. Taking you to the login page in ${Math.max(secondsLeft, 0)}s…`
                            : "PESU-MAX couldn't check your session. You may be offline, or PESU Academy may be down."}
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ backgroundColor: theme.colors.secondaryLight }}>
                    {status === "unknown" && (
                        <Button onClick={reloadPage} sx={{ color: theme.colors.secondary, textTransform: 'none' }}>
                            Reload page
                        </Button>
                    )}
                    <Button
                        variant="contained"
                        onClick={goToLogin}
                        sx={{
                            backgroundColor: theme.colors.primary,
                            textTransform: 'none',
                            '&:hover': { backgroundColor: theme.colors.primaryHover }
                        }}
                    >
                        Log in now
                    </Button>
                </DialogActions>
            </Dialog>
        </Provider>
     );
}

export default App;
