import React, { useMemo } from "react";
import {
  Box,
  Typography,
  TextField,
  IconButton,
  Button,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import { useDispatch, useSelector } from "react-redux";
import {
  addCourse,
  updateCourse,
  removeCourse,
} from "../../redux/gpaSlice.js";
import GradeSelect from "./GradeSelect.jsx";
import theme from "../../Themes/theme.jsx";
import { primaryButtonSx } from "../../styles/styles.js";
import { computeSgpa, formatGpa } from "../../../src/helpers/gpaMath.js";

const isBlankCourse = (course) => course.credits === '' && !course.grade;

const SGPACalculator = () => {
  const dispatch = useDispatch();
  const { courses } = useSelector((state) => state.gpa);

  const validateCourse = (course) => {
    const errors = {};
    // An untouched row is simply ignored rather than flagged.
    if (isBlankCourse(course)) return errors;

    if (course.credits === '') {
      errors.credits = 'Required';
    } else {
      const credits = parseFloat(course.credits);
      if (isNaN(credits) || credits <= 0) {
        errors.credits = 'More than 0';
      } else if (credits > 12) {
        errors.credits = 'Max 12';
      }
    }

    if (!course.grade) {
      errors.grade = 'Required';
    }

    return errors;
  };

  const { sgpa, totalCredits, isValid, courseErrors } = useMemo(() => {
    const errors = {};
    let valid = true;
    const validCourses = [];

    courses.forEach((course) => {
      const courseError = validateCourse(course);
      errors[course.id] = courseError;

      if (Object.keys(courseError).length > 0) {
        valid = false;
      } else if (!isBlankCourse(course)) {
        validCourses.push(course);
      }
    });

    const result = computeSgpa(validCourses);
    if (!valid || result.sgpa === null) {
      return { sgpa: null, totalCredits: 0, isValid: false, courseErrors: errors };
    }

    return {
      sgpa: formatGpa(result.sgpa),
      totalCredits: result.credits,
      isValid: true,
      courseErrors: errors,
    };
  }, [courses]);

  const handleCreditsChange = (id, value) => {
    if (value === '' || /^\d*\.?\d*$/.test(value)) {
      dispatch(updateCourse({ id, field: 'credits', value }));
    }
  };

  const handleGradeChange = (id, value) => {
    dispatch(updateCourse({ id, field: 'grade', value }));
  };

  const handleRemoveCourse = (id) => {
    dispatch(removeCourse(id));
  };

  const handleAddCourse = () => {
    dispatch(addCourse());
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header Row */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 40px',
          gap: '12px',
          padding: '8px 0',
          borderBottom: `1px solid ${theme.colors.secondaryLight}`,
          marginBottom: '8px',
        }}
      >
        <Typography
          sx={{
            fontSize: '12px',
            fontWeight: 600,
            color: theme.colors.secondary,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          Credits
        </Typography>
        <Typography
          sx={{
            fontSize: '12px',
            fontWeight: 600,
            color: theme.colors.secondary,
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}
        >
          Grade
        </Typography>
        <Box /> {/* Spacer for delete button column */}
      </Box>

      {/* Course Rows */}
      <Box sx={{ flex: 1, overflowY: 'auto', paddingBottom: '8px' }}>
        {courses.map((course) => {
          const errors = courseErrors[course.id] || {};
          return (
            <Box
              key={course.id}
              sx={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 40px',
                gap: '12px',
                alignItems: 'flex-start',
                marginBottom: '12px',
              }}
            >
              {/* Credits Input */}
              <Box>
                <TextField
                  size="small"
                  value={course.credits}
                  onChange={(e) => handleCreditsChange(course.id, e.target.value)}
                  placeholder="Credits"
                  error={!!errors.credits}
                  fullWidth
                  inputProps={{
                    inputMode: 'numeric',
                    style: { fontSize: '13px' },
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: '8px',
                      '& fieldset': {
                        borderColor: errors.credits ? theme.colors.danger : theme.colors.secondaryLight,
                      },
                      '&:hover fieldset': {
                        borderColor: errors.credits ? theme.colors.danger : theme.colors.secondary,
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: errors.credits ? theme.colors.danger : theme.colors.primary,
                      },
                    },
                  }}
                />
                {errors.credits && (
                  <Typography
                    sx={{
                      fontSize: '11px',
                      color: theme.colors.danger,
                      marginTop: '2px',
                      marginLeft: '4px',
                    }}
                  >
                    {errors.credits}
                  </Typography>
                )}
              </Box>

              {/* Grade Select */}
              <Box>
                <GradeSelect
                  value={course.grade}
                  onChange={(value) => handleGradeChange(course.id, value)}
                  error={!!errors.grade}
                />
                {errors.grade && (
                  <Typography
                    sx={{
                      fontSize: '11px',
                      color: theme.colors.danger,
                      marginTop: '2px',
                      marginLeft: '4px',
                    }}
                  >
                    {errors.grade}
                  </Typography>
                )}
              </Box>

              {/* Delete Button */}
              <IconButton
                size="small"
                color="error"
                onClick={() => handleRemoveCourse(course.id)}
                disabled={courses.length === 1}
                sx={{
                  color: courses.length === 1 ? theme.colors.textDisabled : theme.colors.danger,
                  padding: '8px',
                  '&:hover': {
                    backgroundColor: courses.length === 1 ? 'transparent' : theme.colors.dangerTint,
                  },
                }}
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          );
        })}
      </Box>

      {/* Add Course Button */}
      <Button
        startIcon={<AddIcon />}
        onClick={handleAddCourse}
        sx={{
          ...primaryButtonSx,
          marginBottom: '16px',
        }}
        variant="contained"
      >
        Add Course
      </Button>

      {/* Result Section - Minimal Style */}
      <Box
        sx={{
          textAlign: 'center',
          padding: '16px',
          backgroundColor: theme.colors.secondaryLight,
          borderRadius: '12px',
        }}
      >
        <Typography
          sx={{
            color: theme.colors.textFaint,
            fontSize: '14px',
            marginBottom: '4px',
          }}
        >
          SGPA
        </Typography>
        <Typography
          sx={{
            fontSize: '32px',
            fontWeight: 600,
            color: isValid ? theme.colors.secondary : theme.colors.textDisabled,
            lineHeight: 1.2,
          }}
        >
          {isValid && sgpa ? sgpa : '—'}
        </Typography>
        <Typography
          sx={{
            color: theme.colors.textMuted,
            fontSize: '12px',
            marginTop: '8px',
          }}
        >
          Total Credits: {isValid ? totalCredits : '—'}
        </Typography>
      </Box>
    </Box>
  );
};

export default SGPACalculator;
