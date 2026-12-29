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
import { save } from "../../../src/utils/storage.js";
import { MATERIAL_FILTER_KEY } from "../../../src/utils/storageKeys.js";
import { selectSelectedCount, setSemester } from "../../redux/courseMaterialSlice.js";
import theme from "../../Themes/theme.jsx";
import { searchInputSx, selectSx, downloadButtonSx } from "../../styles/styles.js";

const CourseMaterialFilters = ({ onDownloadClick }) => {
  const dispatch = useDispatch();
  const [searchInput, setSearchInput] = useState("");
  const { semester, semesters, downloading, search } = useSelector((state) => state.courseMaterial);
  const selectedCount = useSelector(selectSelectedCount);

  const handleSearchChange = (event) => {
    const value = event.target.value;
    setSearchInput(value);
    // Emptying the box goes back to the normal semester view straight away.
    if (value === "" && search !== "") {
      dispatch(setSearch(""));
      save(MATERIAL_FILTER_KEY, "");
    }
  };

  const handleSearchSubmit = () => {
    dispatch(setSearch(searchInput));
    // The unit pages on PESU Academy read this to show only the matching topics.
    save(MATERIAL_FILTER_KEY, searchInput.trim());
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
    <Box sx={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
      <TextField
        size="small"
        placeholder="Search units and topics in all subjects..."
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
        sx={searchInputSx}
      />
      <FormControl size="small" sx={{ minWidth: 140 }}>
        <Select
          value={semester}
          onChange={handleSemesterChange}
          disabled={!!search.trim()}
          title={search.trim() ? "Search covers all semesters" : undefined}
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
