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

module.exports = router;
