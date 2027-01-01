import React, { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import {
  Box,
  TextField,
  InputAdornment,
  IconButton,
  FormControl,
  Select,
  MenuItem,
  Button
} from "@mui/material";
import SearchIcon from '@mui/icons-material/Search';
import DownloadIcon from '@mui/icons-material/Download';
import { setSearch } from "../../redux/courseMaterialSlice.js";
import { selectSelectedCount, setSemester } from "../../redux/courseMaterialSlice.js";
import theme from "../../Themes/theme.jsx";
import { searchInputSx, selectSx, downloadButtonSx, tallPopupSx } from "../../styles/styles.js";

const CourseMaterialFilters = ({ onDownloadClick }) => {
  const dispatch = useDispatch();
  const { search, semester, semesters, downloading } = useSelector((state) => state.courseMaterial);
  const selectedCount = useSelector(selectSelectedCount);
  const [searchInput, setSearchInput] = useState(search);

  const handleSearchChange = (event) => {
    setSearchInput(event.target.value);
  };

  const handleSearchSubmit = () => {
    dispatch(setSearch(searchInput));
  };

  const handleSearchKeyPress = (event) => {
    if (event.key === 'Enter') {
      handleSearchSubmit();
    }
  };

  const handleSemesterChange = (event) => {
    dispatch(setSemester(event.target.value));
  };

  const handleDownloadClick = () => {
    if (selectedCount > 0) {
      onDownloadClick();
    }
  };

  return (
    <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center', ...tallPopupSx({ flexWrap: 'wrap' }) }}>
      <TextField
        size="small"
        placeholder="Search subjects, units, or classes..."
        value={searchInput}
        onChange={handleSearchChange}
        onKeyPress={handleSearchKeyPress}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
            </InputAdornment>
          ),
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                size="small"
                onClick={handleSearchSubmit}
                sx={{
                  padding: '4px',
                  color: theme.colors.primary,
                  '&:hover': {
                    backgroundColor: theme.colors.primaryLight
                  }
                }}
              >
                <SearchIcon sx={{ fontSize: '18px' }} />
              </IconButton>
            </InputAdornment>
          ),
        }}
        sx={{ ...searchInputSx, ...tallPopupSx({ flexBasis: '100%' }) }}
      />
      <FormControl size="small" sx={{ minWidth: 140, ...tallPopupSx({ flex: 1 }) }}>
        <Select
          value={semester}
          onChange={handleSemesterChange}
          sx={selectSx}
        >
          {semesters.map((sem) => (
            <MenuItem key={sem.value} value={sem.value} sx={{ fontSize: '13px' }}>
              {sem.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Button
        variant="contained"
        size="small"
        startIcon={<DownloadIcon />}
        onClick={handleDownloadClick}
        disabled={selectedCount === 0 || downloading}
        sx={downloadButtonSx}
      >
        {selectedCount}
      </Button>
    </Box>
  );
};

export default CourseMaterialFilters;
