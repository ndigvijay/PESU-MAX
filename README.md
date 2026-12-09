# PESU-MAX

PESU-MAX is a tool that makes the best use of pesuacademy. 

## Installation

### Chrome Web Store

[Install PESU-MAX from the Chrome Web Store](https://chromewebstore.google.com/detail/pesu-max/cmdaofpmedkoahlmcihcdaehgenfdnen)

### Firefox Extension

[Install PESU-MAX for Firefox](https://addons.mozilla.org/en-US/firefox/addon/pesu-max/)

### Local Installation

```bash
git clone https://github.com/ndigvijay/PESU-MAX.git
cd PESU-MAX/
npm i
```

### Building the Extension

```bash
npm run build
```

Use the `dist/` folder to load the extension.

## NOTE

Not an official package from PES University, built to make using PESU Academy smoother.

All users data is stored locally in browser. NO proxy servers or External DB connected.

## FEATURES
- course content downloader *(across semesters,courses and units)*
- multi select course content types while downloading course materials
- Attendence calculator
- SGPA calculator
- CGPA calculator
- Faculty Information
- Previous Year Question Papers (PYQs)
- Re-order the PESU Academy side menu

## Export course materials to Folio

Select the courses, units, or classes you want in **Course Materials**. Choose the content types in the download dialog.

- **Download ZIP** uses PESU-MAX's existing archive and optional merge choices.
- **Download .folio** keeps each course unit as its own collection. Readable PDFs stay intact, and PPTX decks become simplified PDFs with text and supported images. ZIP keeps the original Office files and any files Folio cannot read.
- **Open in Folio** opens the collection in Folio Web through Chrome. PESU-MAX saves a .folio backup if direct opening is unavailable, including on Firefox.

Folio exports are prepared locally. When the Folio reader supports opening multi-unit backups, each selected unit with readable material opens in its own study tab.

## Screenshots

### Course Content Downloader
| Download Menu | Content Types |
|:-------------:|:-------------:|
| ![Download Menu](Images/course-content-Download-menu.png) | ![Content Types](Images/course-content-Download-content-types.png) |

### Attendance
| Menu | Statistics |
|:----:|:----------:|
| ![Attendance Menu](Images/attendance-menu.png) | ![Attendance Stats](Images/attendence-stat.png) |

### Calculators
| SGPA Calculator | CGPA Calculator |
|:---------------:|:---------------:|
| ![SGPA](Images/SGPA-calc.png) | ![CGPA](Images/CGPA-calc.png) |

### Faculty Information
| Menu | Profile |
|:----:|:-------:|
| ![Faculty Menu](Images/faculty-menu.png) | ![Faculty Profile](Images/faculty-profile.png) |

### Previous Year Question Papers and Settings
| Previous Year Question Papers | Settings |
|:-----------------------------:|:--------:|
| <img src="Images/pyq.png" alt="Previous Year Question Papers" height="560"> | <img src="Images/settings.png" alt="Settings" height="560"> |

## DEMO VIDEO

https://github.com/user-attachments/assets/f326dab6-3d37-4be4-a399-8b66b4d2739f
