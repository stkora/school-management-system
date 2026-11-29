const router = require('express').Router();
const { adminRegister, getAdminDetail, getAuthProfile, getSchools } = require('../controllers/admin-controller.js');
const {
    sclassCreate, sclassList, deleteSclass, deleteSclasses, getSclassDetail, getSclassStudents,
} = require('../controllers/class-controller.js');
const { complainCreate, complainList } = require('../controllers/complain-controller.js');
const { noticeCreate, noticeList, deleteNotices, deleteNotice, updateNotice } = require('../controllers/notice-controller.js');
const {
    studentRegister, adminCreateStudent, getStudents, getStudentDetail, deleteStudents, deleteStudent, updateStudent,
    studentAttendance, deleteStudentsByClass, updateExamResult, clearAllStudentsAttendanceBySubject,
    clearAllStudentsAttendance, removeStudentAttendanceBySubject, removeStudentAttendance,
} = require('../controllers/student_controller.js');
const {
    subjectCreate, classSubjects, deleteSubjectsByClass, getSubjectDetail, deleteSubject,
    freeSubjectList, allSubjects, deleteSubjects,
} = require('../controllers/subject-controller.js');
const {
    teacherRegister, adminCreateTeacher, getTeachers, getTeacherDetail, deleteTeachers, deleteTeachersByClass,
    deleteTeacher, updateTeacherSubject, teacherAttendance,
} = require('../controllers/teacher-controller.js');
const {
    timetableCreate, timetableList, timetableByClass, timetableByTeacher, timetableUpdate, timetableDelete,
} = require('../controllers/timetable-controller.js');
const {
    assignmentCreate, assignmentList, assignmentByClass, assignmentSubmit,
    assignmentSubmissions, submissionGrade, studentSubmissions, assignmentDelete,
} = require('../controllers/assignment-controller.js');
const {
    feeCreate, feeList, studentFees, feePay, feeDelete,
} = require('../controllers/fee-controller.js');
const {
    examCreate, examList, examByClass, examUpdate, examDelete, getReportCard,
} = require('../controllers/exam-controller.js');
const {
    loadUserProfile, requireOwnSchool, requireRoles, requireSchoolResource,
    requireSelfOrRoles, verifyFirebaseToken,
} = require('../middleware/firebase-auth.js');

router.get('/Schools', getSchools);
router.get('/SclassList/:id', sclassList);
router.get('/Auth/Profile', verifyFirebaseToken, loadUserProfile, getAuthProfile);

router.post('/AdminReg', verifyFirebaseToken, adminRegister);
router.post('/StudentReg', verifyFirebaseToken, studentRegister);
router.post('/TeacherReg', verifyFirebaseToken, teacherRegister);
router.post('/StudentCreate', verifyFirebaseToken, loadUserProfile, requireRoles('Admin'), adminCreateStudent);
router.post('/TeacherCreate', verifyFirebaseToken, loadUserProfile, requireRoles('Admin'), adminCreateTeacher);

router.use(verifyFirebaseToken, loadUserProfile);

router.get('/Admin/:id', requireSelfOrRoles('id', 'Admin'), requireSchoolResource('admins', 'id'), getAdminDetail);

router.post('/SclassCreate', requireRoles('Admin'), sclassCreate);
router.get('/Sclass/:id', requireSchoolResource('classes', 'id'), getSclassDetail);
router.get('/Sclass/Students/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('classes', 'id'), getSclassStudents);
router.delete('/Sclass/:id', requireRoles('Admin'), requireSchoolResource('classes', 'id'), deleteSclass);
router.delete('/Sclasses/:id', requireRoles('Admin'), requireOwnSchool('id'), deleteSclasses);

router.get('/Students/:id', requireRoles('Admin'), requireOwnSchool('id'), getStudents);
router.get('/Student/:id', requireSelfOrRoles('id', 'Admin', 'Teacher'), requireSchoolResource('students', 'id'), getStudentDetail);
router.delete('/Students/:id', requireRoles('Admin'), requireOwnSchool('id'), deleteStudents);
router.delete('/StudentsClass/:id', requireRoles('Admin'), requireSchoolResource('classes', 'id'), deleteStudentsByClass);
router.delete('/Student/:id', requireRoles('Admin'), requireSchoolResource('students', 'id'), deleteStudent);
router.put('/Student/:id', requireRoles('Admin'), requireSchoolResource('students', 'id'), updateStudent);
router.put('/UpdateExamResult/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('students', 'id'), updateExamResult);
router.put('/StudentAttendance/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('students', 'id'), studentAttendance);
router.put('/RemoveAllStudentsSubAtten/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('subjects', 'id'), clearAllStudentsAttendanceBySubject);
router.put('/RemoveAllStudentsAtten/:id', requireRoles('Admin', 'Teacher'), requireOwnSchool('id'), clearAllStudentsAttendance);
router.put('/RemoveStudentSubAtten/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('students', 'id'), removeStudentAttendanceBySubject);
router.put('/RemoveStudentAtten/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('students', 'id'), removeStudentAttendance);

router.get('/Teachers/:id', requireRoles('Admin'), requireOwnSchool('id'), getTeachers);
router.get('/Teacher/:id', requireSelfOrRoles('id', 'Admin'), requireSchoolResource('teachers', 'id'), getTeacherDetail);
router.delete('/Teachers/:id', requireRoles('Admin'), requireOwnSchool('id'), deleteTeachers);
router.delete('/TeachersClass/:id', requireRoles('Admin'), requireSchoolResource('classes', 'id'), deleteTeachersByClass);
router.delete('/Teacher/:id', requireRoles('Admin'), requireSchoolResource('teachers', 'id'), deleteTeacher);
router.put('/TeacherSubject', requireRoles('Admin'), updateTeacherSubject);
router.post('/TeacherAttendance/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('teachers', 'id'), teacherAttendance);

router.post('/NoticeCreate', requireRoles('Admin'), noticeCreate);
router.get('/NoticeList/:id', requireOwnSchool('id'), noticeList);
router.delete('/Notices/:id', requireRoles('Admin'), requireOwnSchool('id'), deleteNotices);
router.delete('/Notice/:id', requireRoles('Admin'), requireSchoolResource('notices', 'id'), deleteNotice);
router.put('/Notice/:id', requireRoles('Admin'), requireSchoolResource('notices', 'id'), updateNotice);

router.post('/ComplainCreate', complainCreate);
router.get('/ComplainList/:id', requireRoles('Admin'), requireOwnSchool('id'), complainList);

router.post('/SubjectCreate', requireRoles('Admin'), subjectCreate);
router.get('/AllSubjects/:id', requireOwnSchool('id'), allSubjects);
router.get('/ClassSubjects/:id', requireSchoolResource('classes', 'id'), classSubjects);
router.get('/FreeSubjectList/:id', requireSchoolResource('classes', 'id'), freeSubjectList);
router.get('/Subject/:id', requireSchoolResource('subjects', 'id'), getSubjectDetail);
router.delete('/Subject/:id', requireRoles('Admin'), requireSchoolResource('subjects', 'id'), deleteSubject);
router.delete('/Subjects/:id', requireRoles('Admin'), requireOwnSchool('id'), deleteSubjects);
router.delete('/SubjectsClass/:id', requireRoles('Admin'), requireSchoolResource('classes', 'id'), deleteSubjectsByClass);

// Timetable & Class Scheduling
router.post('/TimetableCreate', requireRoles('Admin'), timetableCreate);
router.get('/TimetableList/:id', requireOwnSchool('id'), timetableList);
router.get('/TimetableClass/:id', requireSchoolResource('classes', 'id'), timetableByClass);
router.get('/TimetableTeacher/:id', requireSelfOrRoles('id', 'Admin'), requireSchoolResource('teachers', 'id'), timetableByTeacher);
router.put('/Timetable/:id', requireRoles('Admin'), requireSchoolResource('timetables', 'id'), timetableUpdate);
router.delete('/Timetable/:id', requireRoles('Admin'), requireSchoolResource('timetables', 'id'), timetableDelete);

// Assignments & Submissions
router.post('/AssignmentCreate', requireRoles('Admin', 'Teacher'), assignmentCreate);
router.get('/AssignmentList/:id', requireOwnSchool('id'), assignmentList);
router.get('/AssignmentClass/:id', requireSchoolResource('classes', 'id'), assignmentByClass);
router.delete('/Assignment/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('assignments', 'id'), assignmentDelete);
router.post('/AssignmentSubmit/:id', requireRoles('Student'), requireSchoolResource('assignments', 'id'), assignmentSubmit);
router.get('/AssignmentSubmissions/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('assignments', 'id'), assignmentSubmissions);
router.put('/SubmissionGrade/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('submissions', 'id'), submissionGrade);
router.get('/StudentSubmissions/:id', requireSelfOrRoles('id', 'Admin', 'Teacher'), requireSchoolResource('students', 'id'), studentSubmissions);

// Fee Management & Payments
router.post('/FeeCreate', requireRoles('Admin'), feeCreate);
router.get('/FeeList/:id', requireRoles('Admin'), requireOwnSchool('id'), feeList);
router.get('/StudentFees/:id', requireSelfOrRoles('id', 'Admin'), requireSchoolResource('students', 'id'), studentFees);
router.put('/FeePay/:id', requireRoles('Admin', 'Student'), requireSchoolResource('fees', 'id'), feePay);
router.delete('/Fee/:id', requireRoles('Admin'), requireSchoolResource('fees', 'id'), feeDelete);

// Exam Schedules & Report Cards
router.post('/ExamCreate', requireRoles('Admin', 'Teacher'), examCreate);
router.get('/ExamList/:id', requireOwnSchool('id'), examList);
router.get('/ExamClass/:id', requireSchoolResource('classes', 'id'), examByClass);
router.put('/Exam/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('exams', 'id'), examUpdate);
router.delete('/Exam/:id', requireRoles('Admin', 'Teacher'), requireSchoolResource('exams', 'id'), examDelete);
router.get('/ReportCard/:id', requireSelfOrRoles('id', 'Admin', 'Teacher'), requireSchoolResource('students', 'id'), getReportCard);

module.exports = router;
