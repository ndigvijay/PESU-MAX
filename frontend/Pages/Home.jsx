import React, { useState, useEffect } from "react";
import { Alert, Box, Typography, Button, Link } from "@mui/material";
import StarIcon from '@mui/icons-material/Star';
import GitHubIcon from '@mui/icons-material/GitHub';
import { useDispatch } from "react-redux";
import { setCurrentPage } from "../redux/sidebarSlice.js";
import theme from "../Themes/theme.jsx";
import { openAcademySignIn } from "../../src/services/academyTab.js";

const footerLinkSx = {
  color: theme.colors.secondary,
  textDecorationColor: theme.colors.secondary,
  fontStyle: 'italic',
  fontSize: '15px',
  '&:hover': {
    color: theme.colors.primary,
    textDecorationColor: theme.colors.primary
  }
};

const Home = () => {
  const dispatch = useDispatch();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [signInFailed, setSignInFailed] = useState(false);

  useEffect(() => {
    chrome.storage.local.get("userProfile", (result) => {
      setIsLoggedIn(!!result.userProfile);
    });

    const listener = (changes) => {
      if (changes.userProfile) {
        setIsLoggedIn(!!changes.userProfile.newValue);
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }, []);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
        <Box sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '16px'
        }}>
          {!isLoggedIn && (
            <>
            <Button
              variant="contained"
              sx={{
                backgroundColor: theme.colors.solid,
                width: '100%',
                textAlign: 'center',
                padding: '12px'
              }}
              onClick={() => openAcademySignIn().catch(() => setSignInFailed(true))}
            >
              Login to pesu Academy
            </Button>
            {signInFailed && (
              <Alert severity="error">Could not open PESU Academy. Please open it in a new tab.</Alert>
            )}
            <Typography variant="body1" sx={{ textAlign: 'center', padding: '12px' }}>
              if you have just logged in, please wait a minute for the data to be fetched.
            </Typography>
            <Typography variant="body1" sx={{ textAlign: 'center', padding: '12px' }}>
              For a better experience, please login first and load the extension.
            </Typography>
            </>
          )}
          {isLoggedIn && (<Button
            variant="contained"
            sx={{
              backgroundColor: theme.colors.solid,
              width: '100%',
              textAlign: 'center',
              padding: '12px'
            }}
            onClick={() => {
              dispatch(setCurrentPage("courseMaterial"));
            }}
          >
            Download All PESU Materials
          </Button>)}
          {isLoggedIn && (<Button
            variant="contained"
            sx={{
              backgroundColor: theme.colors.solid,
              width: '100%',
              textAlign: 'center',
              padding: '12px'
            }}
            onClick={() => {
              dispatch(setCurrentPage("attendance"));
            }}
          >
            Attendance Calculator
          </Button>)}
          {isLoggedIn && (<Button
            variant="contained"
            sx={{
              backgroundColor: theme.colors.solid,
              width: '100%',
              textAlign: 'center',
              padding: '12px'
            }}
            onClick={() => {
              dispatch(setCurrentPage("gpaCalculator"));
            }}
          >
            GPA Calculator
          </Button>)}
          {isLoggedIn && (<Button
            variant="contained"
            sx={{
              backgroundColor: theme.colors.solid,
              width: '100%',
              textAlign: 'center',
              padding: '12px'
            }}
            onClick={() => {
              dispatch(setCurrentPage("knowYourFaculty"));
            }}
          >
            Know your Faculty
          </Button>)}
          {isLoggedIn && (<Button
            variant="contained"
            sx={{
              backgroundColor: theme.colors.solid,
              width: '100%',
              textAlign: 'center',
              padding: '12px'
            }}
            onClick={() => {
              dispatch(setCurrentPage("pyq"));
            }}
          >
            Download PYQs
          </Button>)}
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '8px',
              padding: '12px',
              border: `1px solid ${theme.colors.primary}`,
              borderRadius: '8px'
            }}
          >
            <Typography variant="body2" sx={{ textAlign: 'center' }}>
              Enjoying PESU MAX? Show some love by starring the repo on GitHub!
            </Typography>
            <Button
              variant="outlined"
              startIcon={<StarIcon />}
              endIcon={<GitHubIcon />}
              component="a"
              href="https://github.com/ndigvijay/PESU-MAX"
              target="_blank"
              rel="noopener noreferrer"
              sx={{
                color: theme.colors.secondary,
                borderColor: theme.colors.secondary,
                textTransform: 'none',
                fontWeight: 600,
                "&:hover": {
                  color: theme.colors.primary,
                  borderColor: theme.colors.secondaryHover,
                  backgroundColor: theme.colors.sunken
                }
              }}
            >
              Star on GitHub
            </Button>
          </Box>
          <Link
            component="button"
            type="button"
            underline="hover"
            variant="body2"
            onClick={() => dispatch(setCurrentPage("changelog"))}
            sx={{ ...footerLinkSx, alignSelf: 'center' }}
          >
            What's new
          </Link>
        </Box>
        <Box
          sx={{
            marginTop: 'auto',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            padding: '0 16px 24px'
          }}
        >
          <Link
            href="https://pesu-max.onrender.com/"
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            variant="body2"
            sx={footerLinkSx}
          >
            Privacy Policy
          </Link>
          <Link
            href="https://github.com/ndigvijay/PESU-MAX/issues"
            target="_blank"
            rel="noopener noreferrer"
            underline="hover"
            variant="body2"
            sx={footerLinkSx}
          >
            Report a bug
          </Link>
        </Box>
    </Box>
   );
}

export default Home;
